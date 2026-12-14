import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BASELINE_SNACK_INTAKE,
  DEFAULT_MEALS,
  DEFAULT_PROFILE,
  getDayTargets,
  HISTORICAL_ANALYTICS_30D,
  WEIGHT_CLASS_CONFIG,
} from '../data/seedData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type {
  AthleteProfile,
  DailyAnalyticsPoint,
  DayMode,
  ImageKey,
  MealEntry,
  ScanResult,
  WeightClass,
} from '../types/nutrition';

const LOCAL_STORAGE_KEY = 'strikers_nutrition_state_v1';
const TODAY_DATE_KEY = '2026-12-13';

interface StoredLocalState {
  profile: AthleteProfile;
  meals: MealEntry[];
}

interface NutritionContextValue {
  profile: AthleteProfile;
  meals: MealEntry[];
  targets: { calories: number; carbs: number; fat: number; protein: number };
  consumed: { calories: number; carbs: number; fat: number; protein: number };
  remainingCalories: number;
  calorieProgressPct: number;
  nextScheduledMeal: MealEntry | null;
  analyticsSeries: DailyAnalyticsPoint[];
  user: User | null;
  authReady: boolean;
  syncing: boolean;
  syncError: string | null;
  setDayMode: (mode: DayMode) => Promise<void>;
  setWeightClass: (weightClass: WeightClass) => Promise<void>;
  updateReadiness: (updates: {
    athleteName?: string;
    currentWeightKg?: number;
    sparringBurnKcal?: number;
    hydrationLiters?: number;
    electrolyteServings?: number;
  }) => Promise<void>;
  adjustHydration: (deltaLiters: number) => Promise<void>;
  adjustElectrolytes: (deltaServings: number) => Promise<void>;
  toggleMealLog: (mealId: string) => Promise<void>;
  swapMeal: (
    mealId: string,
    replacement: {
      title: string;
      description: string;
      calories: number;
      carbs: number;
      fat: number;
      protein: number;
      imageKey: ImageKey;
    }
  ) => Promise<void>;
  addScannedMeal: (scan: ScanResult, multiplier: number) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
}

const NutritionContext = createContext<NutritionContextValue | null>(null);

function readLocalState(): StoredLocalState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return { profile: DEFAULT_PROFILE, meals: DEFAULT_MEALS };
    }
    const parsed = JSON.parse(raw) as Partial<StoredLocalState>;
    return {
      profile: parsed.profile ? { ...DEFAULT_PROFILE, ...parsed.profile } : DEFAULT_PROFILE,
      meals: Array.isArray(parsed.meals) && parsed.meals.length > 0 ? parsed.meals : DEFAULT_MEALS,
    };
  } catch {
    return { profile: DEFAULT_PROFILE, meals: DEFAULT_MEALS };
  }
}

function writeLocalState(state: StoredLocalState) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function NutritionProvider({ children }: { children: React.ReactNode }) {
  const initialLocal = useMemo(() => readLocalState(), []);
  const [profile, setProfile] = useState<AthleteProfile>(initialLocal.profile);
  const [meals, setMeals] = useState<MealEntry[]>(initialLocal.meals);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        setSyncing(true);
        setSyncError(null);
        try {
          const userDocRef = doc(db, 'users', nextUser.uid);
          let userSnap;
          try {
            userSnap = await getDoc(userDocRef);
          } catch (error) {
            handleFirestoreError(error, OperationType.GET, `users/${nextUser.uid}`);
          }

          if (!userSnap.exists()) {
            const batch = writeBatch(db);
            const seedProfile: AthleteProfile = {
              ...DEFAULT_PROFILE,
              athleteName: (nextUser.displayName || DEFAULT_PROFILE.athleteName).slice(0, 80),
            };
            batch.set(userDocRef, {
              uid: nextUser.uid,
              athleteName: seedProfile.athleteName,
              weightClass: seedProfile.weightClass,
              dayMode: seedProfile.dayMode,
              currentWeightKg: seedProfile.currentWeightKg,
              targetWeightKg: seedProfile.targetWeightKg,
              sparringBurnKcal: seedProfile.sparringBurnKcal,
              hydrationLiters: seedProfile.hydrationLiters,
              hydrationGoalLiters: seedProfile.hydrationGoalLiters,
              electrolyteServings: seedProfile.electrolyteServings,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            for (const meal of DEFAULT_MEALS) {
              const mealRef = doc(db, 'users', nextUser.uid, 'meals', meal.id);
              batch.set(mealRef, {
                ownerId: nextUser.uid,
                title: meal.title,
                description: meal.description,
                timingCategory: meal.timingCategory,
                timingLabel: meal.timingLabel,
                imageKey: meal.imageKey,
                calories: meal.calories,
                carbs: meal.carbs,
                fat: meal.fat,
                protein: meal.protein,
                logged: meal.logged,
                loggedAtLabel: meal.loggedAtLabel,
                sortOrder: meal.sortOrder,
                source: meal.source,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }

            try {
              await batch.commit();
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, `users/${nextUser.uid}`);
            }

            setProfile(seedProfile);
            setMeals(DEFAULT_MEALS);
          } else {
            const data = userSnap.data();
            const loadedProfile: AthleteProfile = {
              athleteName: String(data.athleteName || DEFAULT_PROFILE.athleteName),
              weightClass: (data.weightClass as WeightClass) || DEFAULT_PROFILE.weightClass,
              dayMode: (data.dayMode as DayMode) || DEFAULT_PROFILE.dayMode,
              currentWeightKg: Number(data.currentWeightKg ?? DEFAULT_PROFILE.currentWeightKg),
              targetWeightKg: Number(data.targetWeightKg ?? DEFAULT_PROFILE.targetWeightKg),
              sparringBurnKcal: Number(data.sparringBurnKcal ?? DEFAULT_PROFILE.sparringBurnKcal),
              hydrationLiters: Number(data.hydrationLiters ?? DEFAULT_PROFILE.hydrationLiters),
              hydrationGoalLiters: Number(
                data.hydrationGoalLiters ?? DEFAULT_PROFILE.hydrationGoalLiters
              ),
              electrolyteServings: Number(
                data.electrolyteServings ?? DEFAULT_PROFILE.electrolyteServings
              ),
            };
            setProfile(loadedProfile);

            const mealsPath = `users/${nextUser.uid}/meals`;
            try {
              const mealsQ = query(
                collection(db, mealsPath),
                where('ownerId', '==', nextUser.uid),
                orderBy('sortOrder', 'asc'),
                limit(30)
              );
              const mealsSnap = await getDocs(mealsQ);
              const loadedMeals: MealEntry[] = mealsSnap.docs.map((d) => {
                const m = d.data();
                return {
                  id: d.id,
                  title: String(m.title),
                  description: String(m.description),
                  timingCategory: m.timingCategory === 'pre' ? 'pre' : 'post',
                  timingLabel: String(m.timingLabel),
                  imageKey: (m.imageKey as ImageKey) || 'bibimbap',
                  calories: Number(m.calories),
                  carbs: Number(m.carbs),
                  fat: Number(m.fat),
                  protein: Number(m.protein),
                  logged: Boolean(m.logged),
                  loggedAtLabel: String(m.loggedAtLabel || ''),
                  sortOrder: Number(m.sortOrder || 0),
                  source: m.source === 'scan' ? 'scan' : 'plan',
                };
              });
              if (loadedMeals.length > 0) {
                setMeals(loadedMeals);
              }
            } catch (error) {
              handleFirestoreError(error, OperationType.LIST, mealsPath);
            }
          }
        } catch (err) {
          setSyncError(err instanceof Error ? err.message : 'Unable to sync with Firestore.');
        } finally {
          setSyncing(false);
        }
      } else {
        const local = readLocalState();
        setProfile(local.profile);
        setMeals(local.meals);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      writeLocalState({ profile, meals });
    }
  }, [profile, meals, user]);

  const targets = useMemo(
    () => getDayTargets(profile.weightClass, profile.dayMode),
    [profile.weightClass, profile.dayMode]
  );

  const consumed = useMemo(() => {
    return meals.reduce(
      (acc, meal) => {
        if (!meal.logged) return acc;
        return {
          calories: acc.calories + meal.calories,
          carbs: acc.carbs + meal.carbs,
          fat: acc.fat + meal.fat,
          protein: acc.protein + meal.protein,
        };
      },
      { ...BASELINE_SNACK_INTAKE }
    );
  }, [meals]);

  const remainingCalories = targets.calories - consumed.calories;
  const calorieProgressPct = Math.min(
    100,
    Math.max(0, Math.round((consumed.calories / targets.calories) * 100))
  );

  const nextScheduledMeal = useMemo(() => {
    return meals.find((m) => !m.logged) || meals[meals.length - 1] || null;
  }, [meals]);

  const analyticsSeries = useMemo<DailyAnalyticsPoint[]>(() => {
    const todayPoint: DailyAnalyticsPoint = {
      dateKey: TODAY_DATE_KEY,
      dayLabel: 'Today',
      shortLabel: 'Today',
      calories: consumed.calories,
      goalCalories: targets.calories,
      carbs: consumed.carbs,
      fat: consumed.fat,
      protein: consumed.protein,
    };
    return [...HISTORICAL_ANALYTICS_30D, todayPoint];
  }, [consumed, targets.calories]);

  const syncDailyLogIfSignedIn = useCallback(
    async (nextMeals: MealEntry[], nextProfile: AthleteProfile) => {
      if (!user || !user.emailVerified) return;
      const nextTargets = getDayTargets(nextProfile.weightClass, nextProfile.dayMode);
      const totals = nextMeals.reduce(
        (acc, m) =>
          m.logged
            ? {
                calories: acc.calories + m.calories,
                carbs: acc.carbs + m.carbs,
                fat: acc.fat + m.fat,
                protein: acc.protein + m.protein,
              }
            : acc,
        { ...BASELINE_SNACK_INTAKE }
      );
      const logRef = doc(db, 'users', user.uid, 'dailyLogs', TODAY_DATE_KEY);
      try {
        const snap = await getDoc(logRef);
        if (snap.exists()) {
          await updateDoc(logRef, {
            calories: totals.calories,
            goalCalories: nextTargets.calories,
            carbs: totals.carbs,
            fat: totals.fat,
            protein: totals.protein,
            weightKg: nextProfile.currentWeightKg,
            hydrationLiters: nextProfile.hydrationLiters,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(logRef, {
            ownerId: user.uid,
            dateKey: TODAY_DATE_KEY,
            dayLabel: 'Today',
            calories: totals.calories,
            goalCalories: nextTargets.calories,
            carbs: totals.carbs,
            fat: totals.fat,
            protein: totals.protein,
            weightKg: nextProfile.currentWeightKg,
            hydrationLiters: nextProfile.hydrationLiters,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/dailyLogs/${TODAY_DATE_KEY}`);
      }
    },
    [user]
  );

  const setDayMode = useCallback(
    async (dayMode: DayMode) => {
      const nextProfile = { ...profile, dayMode };
      setProfile(nextProfile);
      if (user && user.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), { dayMode, updatedAt: serverTimestamp() });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [profile, user]
  );

  const setWeightClass = useCallback(
    async (weightClass: WeightClass) => {
      const targetWeightKg = WEIGHT_CLASS_CONFIG[weightClass].limitKg;
      const nextProfile = { ...profile, weightClass, targetWeightKg };
      setProfile(nextProfile);
      if (user && user.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), {
            weightClass,
            targetWeightKg,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [profile, user]
  );

  const updateReadiness = useCallback(
    async (updates: {
      athleteName?: string;
      currentWeightKg?: number;
      sparringBurnKcal?: number;
      hydrationLiters?: number;
      electrolyteServings?: number;
    }) => {
      const nextProfile: AthleteProfile = {
        ...profile,
        athleteName:
          updates.athleteName !== undefined
            ? updates.athleteName.trim().slice(0, 80) || profile.athleteName
            : profile.athleteName,
        currentWeightKg:
          updates.currentWeightKg !== undefined
            ? Math.min(200, Math.max(30, Number(updates.currentWeightKg.toFixed(1))))
            : profile.currentWeightKg,
        sparringBurnKcal:
          updates.sparringBurnKcal !== undefined
            ? Math.min(5000, Math.max(0, Math.round(updates.sparringBurnKcal)))
            : profile.sparringBurnKcal,
        hydrationLiters:
          updates.hydrationLiters !== undefined
            ? Math.min(15, Math.max(0, Number(updates.hydrationLiters.toFixed(2))))
            : profile.hydrationLiters,
        electrolyteServings:
          updates.electrolyteServings !== undefined
            ? Math.min(20, Math.max(0, Math.round(updates.electrolyteServings)))
            : profile.electrolyteServings,
      };
      setProfile(nextProfile);

      if (user && user.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), {
            athleteName: nextProfile.athleteName,
            weightClass: nextProfile.weightClass,
            dayMode: nextProfile.dayMode,
            currentWeightKg: nextProfile.currentWeightKg,
            targetWeightKg: nextProfile.targetWeightKg,
            sparringBurnKcal: nextProfile.sparringBurnKcal,
            hydrationLiters: nextProfile.hydrationLiters,
            hydrationGoalLiters: nextProfile.hydrationGoalLiters,
            electrolyteServings: nextProfile.electrolyteServings,
            updatedAt: serverTimestamp(),
          });
          await syncDailyLogIfSignedIn(meals, nextProfile);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [profile, meals, user, syncDailyLogIfSignedIn]
  );

  const adjustHydration = useCallback(
    async (deltaLiters: number) => {
      const nextLiters = Math.min(
        15,
        Math.max(0, Number((profile.hydrationLiters + deltaLiters).toFixed(2)))
      );
      const nextProfile: AthleteProfile = { ...profile, hydrationLiters: nextLiters };
      setProfile(nextProfile);
      if (user && user.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), {
            hydrationLiters: nextLiters,
            updatedAt: serverTimestamp(),
          });
          await syncDailyLogIfSignedIn(meals, nextProfile);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [profile, meals, user, syncDailyLogIfSignedIn]
  );

  const adjustElectrolytes = useCallback(
    async (deltaServings: number) => {
      const nextServings = Math.min(20, Math.max(0, profile.electrolyteServings + deltaServings));
      const nextProfile: AthleteProfile = { ...profile, electrolyteServings: nextServings };
      setProfile(nextProfile);
      if (user && user.emailVerified) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, path), {
            electrolyteServings: nextServings,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [profile, user]
  );

  const toggleMealLog = useCallback(
    async (mealId: string) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      let updatedMeal: MealEntry | undefined;

      const nextMeals = meals.map((m) => {
        if (m.id !== mealId) return m;
        const nextLogged = !m.logged;
        updatedMeal = {
          ...m,
          logged: nextLogged,
          loggedAtLabel: nextLogged ? `Logged at ${timeStr}` : '',
        };
        return updatedMeal;
      });
      setMeals(nextMeals);

      if (user && user.emailVerified && updatedMeal) {
        const path = `users/${user.uid}/meals/${mealId}`;
        try {
          await updateDoc(doc(db, path), {
            logged: updatedMeal.logged,
            loggedAtLabel: updatedMeal.loggedAtLabel,
            updatedAt: serverTimestamp(),
          });
          await syncDailyLogIfSignedIn(nextMeals, profile);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [meals, profile, user, syncDailyLogIfSignedIn]
  );

  const swapMeal = useCallback(
    async (
      mealId: string,
      replacement: {
        title: string;
        description: string;
        calories: number;
        carbs: number;
        fat: number;
        protein: number;
        imageKey: ImageKey;
      }
    ) => {
      const nextMeals = meals.map((m) =>
        m.id === mealId
          ? {
              ...m,
              title: replacement.title,
              description: replacement.description,
              calories: replacement.calories,
              carbs: replacement.carbs,
              fat: replacement.fat,
              protein: replacement.protein,
              imageKey: replacement.imageKey,
              customImageDataUrl: undefined,
            }
          : m
      );
      setMeals(nextMeals);

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/meals/${mealId}`;
        try {
          await updateDoc(doc(db, path), {
            title: replacement.title,
            description: replacement.description,
            calories: replacement.calories,
            carbs: replacement.carbs,
            fat: replacement.fat,
            protein: replacement.protein,
            imageKey: replacement.imageKey,
            updatedAt: serverTimestamp(),
          });
          await syncDailyLogIfSignedIn(nextMeals, profile);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [meals, profile, user, syncDailyLogIfSignedIn]
  );

  const addScannedMeal = useCallback(
    async (scan: ScanResult, multiplier: number) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const newId = `scan-${Date.now()}`;
      const newMeal: MealEntry = {
        id: newId,
        title: scan.foodName.slice(0, 100),
        description: scan.description.slice(0, 200),
        timingCategory: scan.timingCategory,
        timingLabel: `${scan.timingCategory === 'pre' ? 'Pre-Training' : 'Post-Sparring'} · ${timeStr}`,
        imageKey: scan.imageKey,
        customImageDataUrl: scan.imageUrl.startsWith('data:') ? scan.imageUrl : undefined,
        calories: Math.round(scan.calories * multiplier),
        carbs: Math.round(scan.carbs * multiplier),
        fat: Math.round(scan.fat * multiplier),
        protein: Math.round(scan.protein * multiplier),
        logged: true,
        loggedAtLabel: `Logged at ${timeStr}`,
        sortOrder: meals.length + 1,
        source: 'scan',
      };

      const nextMeals = [...meals, newMeal];
      setMeals(nextMeals);

      if (user && user.emailVerified) {
        const path = `users/${user.uid}/meals/${newId}`;
        try {
          await setDoc(doc(db, path), {
            ownerId: user.uid,
            title: newMeal.title,
            description: newMeal.description,
            timingCategory: newMeal.timingCategory,
            timingLabel: newMeal.timingLabel,
            imageKey: newMeal.imageKey,
            calories: newMeal.calories,
            carbs: newMeal.carbs,
            fat: newMeal.fat,
            protein: newMeal.protein,
            logged: newMeal.logged,
            loggedAtLabel: newMeal.loggedAtLabel,
            sortOrder: newMeal.sortOrder,
            source: newMeal.source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await syncDailyLogIfSignedIn(nextMeals, profile);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
    },
    [meals, profile, user, syncDailyLogIfSignedIn]
  );

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Google sign-in failed.');
    }
  }, []);

  const signOutAccount = useCallback(async () => {
    setSyncError(null);
    await signOut(auth);
  }, []);

  const value: NutritionContextValue = {
    profile,
    meals,
    targets,
    consumed,
    remainingCalories,
    calorieProgressPct,
    nextScheduledMeal,
    analyticsSeries,
    user,
    authReady,
    syncing,
    syncError,
    setDayMode,
    setWeightClass,
    updateReadiness,
    adjustHydration,
    adjustElectrolytes,
    toggleMealLog,
    swapMeal,
    addScannedMeal,
    signInWithGoogle,
    signOutAccount,
  };

  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}

export function useNutrition() {
  const ctx = useContext(NutritionContext);
  if (!ctx) {
    throw new Error('useNutrition must be used inside NutritionProvider');
  }
  return ctx;
}
