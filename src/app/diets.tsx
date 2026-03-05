/* 
  Assumed Supabase schema for diets:

  Table: diet_plans
    - id: uuid (primary key)
    - name: text
    - description: text null
    - student_id: uuid null (references students.id)
    - created_at: timestamptz default now()

  Table: diet_meals
    - id: uuid (primary key)
    - diet_plan_id: uuid (references diet_plans.id)
    - meal_name: text        (e.g. Breakfast, Lunch)
    - food: text             (description of the food)
    - calories: integer null (kcal for the meal)
*/

'use client';

import { FormEvent, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Student = {
  id: string;
  name: string;
};

type DietPlan = {
  id: string;
  name: string;
  description: string | null;
  student_id: string | null;
  created_at?: string;
};

type DietMeal = {
  id: string;
  diet_plan_id: string;
  meal_name: string;
  food: string;
  calories: number | null;
};

type DietWithMeals = DietPlan & {
  meals: DietMeal[];
};

type MealForm = {
  id: string;
  meal_name: string;
  food: string;
  calories: string;
};

export default function DietsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [diets, setDiets] = useState<DietWithMeals[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [studentId, setStudentId] = useState<string>('');
  const [meals, setMeals] = useState<MealForm[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setDescription('');
    setStudentId('');
    setMeals([]);
    setEditingId(null);
  };

  const fetchStudentsAndDiets = async () => {
    setLoading(true);
    setError(null);

    const [{ data: studentsData, error: studentsError }, { data: dietsData, error: dietsError }] =
      await Promise.all([
        supabase.from('students').select('id, name').order('name', { ascending: true }),
        supabase.from('diet_plans').select('*').order('created_at', { ascending: false }),
      ]);

    if (studentsError) {
      setError(studentsError.message);
      setStudents([]);
      setDiets([]);
      setLoading(false);
      return;
    }

    setStudents(
      (studentsData || []).map((s: any) => ({
        id: s.id,
        name: s.name,
      }))
    );

    if (dietsError) {
      setError(dietsError.message);
      setDiets([]);
      setLoading(false);
      return;
    }

    const baseDiets: DietPlan[] =
      (dietsData || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        description: d.description ?? null,
        student_id: d.student_id ?? null,
        created_at: d.created_at,
      })) ?? [];

    if (baseDiets.length === 0) {
      setDiets([]);
      setLoading(false);
      return;
    }

    const dietIds = baseDiets.map((d) => d.id);

    const { data: mealsData, error: mealsError } = await supabase
      .from('diet_meals')
      .select('*')
      .in('diet_plan_id', dietIds);

    if (mealsError) {
      setError(mealsError.message);
      setDiets(
        baseDiets.map((d) => ({
          ...d,
          meals: [],
        }))
      );
      setLoading(false);
      return;
    }

    const groupedMeals: Record<string, DietMeal[]> = {};
    (mealsData || []).forEach((m: any) => {
      const dietId: string = m.diet_plan_id;
      if (!groupedMeals[dietId]) {
        groupedMeals[dietId] = [];
      }
      groupedMeals[dietId].push({
        id: m.id,
        diet_plan_id: dietId,
        meal_name: m.meal_name,
        food: m.food,
        calories: m.calories,
      });
    });

    setDiets(
      baseDiets.map((d) => ({
        ...d,
        meals: groupedMeals[d.id] || [],
      }))
    );

    setLoading(false);
  };

  useEffect(() => {
    fetchStudentsAndDiets();
  }, []);

  const handleAddMealRow = () => {
    setMeals((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        meal_name: '',
        food: '',
        calories: '',
      },
    ]);
  };

  const handleRemoveMealRow = (id: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== id));
  };

  const handleMealChange = (
    id: string,
    field: keyof Omit<MealForm, 'id'>,
    value: string
  ) => {
    setMeals((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              [field]: value,
            }
          : m
      )
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    if (!name.trim()) {
      setError('Diet plan name is required.');
      setSaving(false);
      return;
    }

    const preparedMeals = meals
      .map((m) => ({
        ...m,
        meal_name: m.meal_name.trim(),
        food: m.food.trim(),
        calories: m.calories.trim(),
      }))
      .filter((m) => m.food.length > 0);

    if (preparedMeals.length === 0) {
      setError('Add at least one meal with a food description.');
      setSaving(false);
      return;
    }

    const mealsPayload = preparedMeals.map((m) => {
      const caloriesValue = m.calories ? Number(m.calories) : null;

      if (m.calories && Number.isNaN(caloriesValue)) {
        throw new Error('Calories must be a valid number.');
      }

      return {
        meal_name: m.meal_name || 'Meal',
        food: m.food,
        calories: caloriesValue,
      };
    });

    try {
      let dietId = editingId;

      if (editingId) {
        const { error: updateError } = await supabase
          .from('diet_plans')
          .update({
            name: name.trim(),
            description: description.trim() || null,
            student_id: studentId || null,
          })
          .eq('id', editingId);

        if (updateError) {
          setError(updateError.message);
          setSaving(false);
          return;
        }

        const { error: deleteMealsError } = await supabase
          .from('diet_meals')
          .delete()
          .eq('diet_plan_id', editingId);

        if (deleteMealsError) {
          setError(deleteMealsError.message);
          setSaving(false);
          return;
        }
      } else {
        const { data: insertDietData, error: insertDietError } = await supabase
          .from('diet_plans')
          .insert({
            name: name.trim(),
            description: description.trim() || null,
            student_id: studentId || null,
          })
          .select()
          .single();

        if (insertDietError) {
          setError(insertDietError.message);
          setSaving(false);
          return;
        }

        dietId = (insertDietData as { id: string }).id;
      }

      if (!dietId) {
        setError('Failed to determine diet plan id.');
        setSaving(false);
        return;
      }

      const insertMeals = mealsPayload.map((m) => ({
        ...m,
        diet_plan_id: dietId,
      }));

      const { error: insertMealsError } = await supabase
        .from('diet_meals')
        .insert(insertMeals);

      if (insertMealsError) {
        setError(insertMealsError.message);
        setSaving(false);
        return;
      }

      setSaving(false);
      resetForm();
      fetchStudentsAndDiets();
    } catch (err: any) {
      setError(err.message || 'Unexpected error while saving diet plan.');
      setSaving(false);
    }
  };

  const handleEdit = (diet: DietWithMeals) => {
    setEditingId(diet.id);
    setName(diet.name);
    setDescription(diet.description ?? '');
    setStudentId(diet.student_id ?? '');
    setMeals(
      (diet.meals || []).map((m) => ({
        id: m.id,
        meal_name: m.meal_name,
        food: m.food,
        calories: m.calories != null ? String(m.calories) : '',
      }))
    );
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this diet plan?');
    if (!confirmed) return;

    setError(null);

    const { error: deleteMealsError } = await supabase
      .from('diet_meals')
      .delete()
      .eq('diet_plan_id', id);

    if (deleteMealsError) {
      setError(deleteMealsError.message);
      return;
    }

    const { error: deleteDietError } = await supabase.from('diet_plans').delete().eq('id', id);

    if (deleteDietError) {
      setError(deleteDietError.message);
      return;
    }

    setDiets((prev) => prev.filter((d) => d.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  const getStudentName = (studentIdValue: string | null) => {
    if (!studentIdValue) return '-';
    const student = students.find((s) => s.id === studentIdValue);
    return student ? student.name : '-';
  };

  const getTotalCalories = (diet: DietWithMeals) => {
    return diet.meals.reduce((total, meal) => total + (meal.calories ?? 0), 0);
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Diet plans</h1>
        </header>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {editingId ? 'Edit diet plan' : 'Create diet plan'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Plan name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Cutting, Bulking, Maintenance..."
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Optional notes or goals for this diet plan"
                />
              </div>

              <div>
                <label
                  htmlFor="student"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Assign to student
                </label>
                <select
                  id="student"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-gray-700">Meals</h3>
                  <button
                    type="button"
                    onClick={handleAddMealRow}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    + Add meal
                  </button>
                </div>

                {meals.length === 0 && (
                  <p className="text-xs text-gray-500">
                    No meals yet. Add meals with food and calories.
                  </p>
                )}

                <div className="space-y-3">
                  {meals.map((meal) => (
                    <div
                      key={meal.id}
                      className="rounded-md border border-gray-200 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={meal.meal_name}
                          onChange={(e) =>
                            handleMealChange(meal.id, 'meal_name', e.target.value)
                          }
                          className="block w-1/3 rounded-md border border-gray-300 px-3 py-2 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Breakfast, Lunch..."
                        />
                        <input
                          type="text"
                          value={meal.food}
                          onChange={(e) =>
                            handleMealChange(meal.id, 'food', e.target.value)
                          }
                          className="block w-full rounded-md border border-gray-300 px-3 py-2 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Oats with whey and banana"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveMealRow(meal.id)}
                          className="ml-2 text-xs font-medium text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-gray-600">
                            Calories (kcal)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={meal.calories}
                            onChange={(e) =>
                              handleMealChange(meal.id, 'calories', e.target.value)
                            }
                            className="block w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="450"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  {saving
                    ? editingId
                      ? 'Saving...'
                      : 'Creating...'
                    : editingId
                      ? 'Save changes'
                      : 'Create diet plan'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-sm font-medium text-gray-600 hover:text-gray-900"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="rounded-lg bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-gray-900">Diet plans list</h2>
              {loading && (
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Loading...
                </span>
              )}
            </div>

            {!loading && diets.length === 0 && (
              <p className="text-sm text-gray-500">
                No diet plans found. Create the first one using the form.
              </p>
            )}

            {diets.length > 0 && (
              <div className="space-y-3">
                {diets.map((diet) => (
                  <div
                    key={diet.id}
                    className="rounded-lg border border-gray-200 p-4"
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          {diet.name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          Assigned to: {getStudentName(diet.student_id)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Total calories: {getTotalCalories(diet)} kcal
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleEdit(diet)}
                          className="text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(diet.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {diet.description && (
                      <p className="mb-3 text-xs text-gray-700">
                        {diet.description}
                      </p>
                    )}

                    {diet.meals.length > 0 && (
                      <div>
                        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Meals
                        </h4>
                        <ul className="space-y-1">
                          {diet.meals.map((meal) => (
                            <li
                              key={meal.id}
                              className="flex items-center justify-between text-xs text-gray-800"
                            >
                              <span>
                                {meal.meal_name ? `${meal.meal_name}: ` : ''}
                                {meal.food}
                              </span>
                              <span className="text-gray-500">
                                {meal.calories != null ? `${meal.calories} kcal` : '-'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

