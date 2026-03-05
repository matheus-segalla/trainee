'use client';

import { FormEvent, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Student = {
  id: string;
  name: string;
};

type Workout = {
  id: string;
  name: string;
  description: string | null;
  student_id: string | null;
  created_at?: string;
};

type WorkoutExercise = {
  id: string;
  workout_id: string;
  name: string;
  sets: number | null;
  reps: number | null;
};

type WorkoutWithExercises = Workout & {
  exercises: WorkoutExercise[];
};

type ExerciseForm = {
  id: string;
  name: string;
  sets: string;
  reps: string;
};

export default function WorkoutsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutWithExercises[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [studentId, setStudentId] = useState<string>('');
  const [exercises, setExercises] = useState<ExerciseForm[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setDescription('');
    setStudentId('');
    setExercises([]);
    setEditingId(null);
  };

  const fetchStudentsAndWorkouts = async () => {
    setLoading(true);
    setError(null);

    const [{ data: studentsData, error: studentsError }, { data: workoutsData, error: workoutsError }] =
      await Promise.all([
        supabase.from('students').select('id, name').order('name', { ascending: true }),
        supabase.from('workouts').select('*').order('created_at', { ascending: false }),
      ]);

    if (studentsError) {
      setError(studentsError.message);
      setStudents([]);
      setWorkouts([]);
      setLoading(false);
      return;
    }

    setStudents(
      (studentsData || []).map((s: any) => ({
        id: s.id,
        name: s.name,
      }))
    );

    if (workoutsError) {
      setError(workoutsError.message);
      setWorkouts([]);
      setLoading(false);
      return;
    }

    const baseWorkouts: Workout[] =
      (workoutsData || []).map((w: any) => ({
        id: w.id,
        name: w.name,
        description: w.description ?? null,
        student_id: w.student_id ?? null,
        created_at: w.created_at,
      })) ?? [];

    if (baseWorkouts.length === 0) {
      setWorkouts([]);
      setLoading(false);
      return;
    }

    const workoutIds = baseWorkouts.map((w) => w.id);

    const { data: exercisesData, error: exercisesError } = await supabase
      .from('workout_exercises')
      .select('*')
      .in('workout_id', workoutIds);

    if (exercisesError) {
      setError(exercisesError.message);
      setWorkouts(
        baseWorkouts.map((w) => ({
          ...w,
          exercises: [],
        }))
      );
      setLoading(false);
      return;
    }

    const groupedExercises: Record<string, WorkoutExercise[]> = {};
    (exercisesData || []).forEach((e: any) => {
      const workoutId: string = e.workout_id;
      if (!groupedExercises[workoutId]) {
        groupedExercises[workoutId] = [];
      }
      groupedExercises[workoutId].push({
        id: e.id,
        workout_id: workoutId,
        name: e.name,
        sets: e.sets,
        reps: e.reps,
      });
    });

    setWorkouts(
      baseWorkouts.map((w) => ({
        ...w,
        exercises: groupedExercises[w.id] || [],
      }))
    );

    setLoading(false);
  };

  useEffect(() => {
    fetchStudentsAndWorkouts();
  }, []);

  const handleAddExerciseRow = () => {
    setExercises((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        sets: '',
        reps: '',
      },
    ]);
  };

  const handleRemoveExerciseRow = (id: string) => {
    setExercises((prev) => prev.filter((e) => e.id !== id));
  };

  const handleExerciseChange = (id: string, field: keyof Omit<ExerciseForm, 'id'>, value: string) => {
    setExercises((prev) =>
      prev.map((e) =>
        e.id === id
          ? {
              ...e,
              [field]: value,
            }
          : e
      )
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    if (!name.trim()) {
      setError('Workout name is required.');
      setSaving(false);
      return;
    }

    const preparedExercises = exercises
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: ex.sets.trim(),
        reps: ex.reps.trim(),
      }))
      .filter((ex) => ex.name.length > 0);

    if (preparedExercises.length === 0) {
      setError('Add at least one exercise with a name.');
      setSaving(false);
      return;
    }

    const exercisesPayload = preparedExercises.map((ex) => {
      const setsValue = ex.sets ? Number(ex.sets) : null;
      const repsValue = ex.reps ? Number(ex.reps) : null;

      if (ex.sets && Number.isNaN(setsValue)) {
        throw new Error('Sets must be a valid number.');
      }

      if (ex.reps && Number.isNaN(repsValue)) {
        throw new Error('Reps must be a valid number.');
      }

      return {
        name: ex.name,
        sets: setsValue,
        reps: repsValue,
      };
    });

    try {
      let workoutId = editingId;

      if (editingId) {
        const { error: updateError } = await supabase
          .from('workouts')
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

        const { error: deleteExercisesError } = await supabase
          .from('workout_exercises')
          .delete()
          .eq('workout_id', editingId);

        if (deleteExercisesError) {
          setError(deleteExercisesError.message);
          setSaving(false);
          return;
        }
      } else {
        const { data: insertWorkoutData, error: insertWorkoutError } = await supabase
          .from('workouts')
          .insert({
            name: name.trim(),
            description: description.trim() || null,
            student_id: studentId || null,
          })
          .select()
          .single();

        if (insertWorkoutError) {
          setError(insertWorkoutError.message);
          setSaving(false);
          return;
        }

        workoutId = (insertWorkoutData as { id: string }).id;
      }

      if (!workoutId) {
        setError('Failed to determine workout id.');
        setSaving(false);
        return;
      }

      const insertExercises = exercisesPayload.map((ex) => ({
        ...ex,
        workout_id: workoutId,
      }));

      const { error: insertExercisesError } = await supabase
        .from('workout_exercises')
        .insert(insertExercises);

      if (insertExercisesError) {
        setError(insertExercisesError.message);
        setSaving(false);
        return;
      }

      setSaving(false);
      resetForm();
      fetchStudentsAndWorkouts();
    } catch (err: any) {
      setError(err.message || 'Unexpected error while saving workout.');
      setSaving(false);
    }
  };

  const handleEdit = (workout: WorkoutWithExercises) => {
    setEditingId(workout.id);
    setName(workout.name);
    setDescription(workout.description ?? '');
    setStudentId(workout.student_id ?? '');
    setExercises(
      (workout.exercises || []).map((ex) => ({
        id: ex.id,
        name: ex.name,
        sets: ex.sets != null ? String(ex.sets) : '',
        reps: ex.reps != null ? String(ex.reps) : '',
      }))
    );
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this workout?');
    if (!confirmed) return;

    setError(null);

    const { error: deleteExercisesError } = await supabase
      .from('workout_exercises')
      .delete()
      .eq('workout_id', id);

    if (deleteExercisesError) {
      setError(deleteExercisesError.message);
      return;
    }

    const { error: deleteWorkoutError } = await supabase.from('workouts').delete().eq('id', id);

    if (deleteWorkoutError) {
      setError(deleteWorkoutError.message);
      return;
    }

    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  const getStudentName = (studentIdValue: string | null) => {
    if (!studentIdValue) return '-';
    const student = students.find((s) => s.id === studentIdValue);
    return student ? student.name : '-';
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Workouts</h1>
        </header>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {editingId ? 'Edit workout' : 'Create workout'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Workout name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Full body, Push day..."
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
                  placeholder="Optional notes for this workout"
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
                  <h3 className="text-sm font-medium text-gray-700">Exercises</h3>
                  <button
                    type="button"
                    onClick={handleAddExerciseRow}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    + Add exercise
                  </button>
                </div>

                {exercises.length === 0 && (
                  <p className="text-xs text-gray-500">
                    No exercises yet. Add exercises with sets and reps.
                  </p>
                )}

                <div className="space-y-3">
                  {exercises.map((exercise) => (
                    <div
                      key={exercise.id}
                      className="rounded-md border border-gray-200 p-3"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={exercise.name}
                          onChange={(e) =>
                            handleExerciseChange(exercise.id, 'name', e.target.value)
                          }
                          className="block w-full rounded-md border border-gray-300 px-3 py-2 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          placeholder="Exercise name (e.g. Bench press)"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExerciseRow(exercise.id)}
                          className="ml-2 text-xs font-medium text-red-600 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-gray-600">
                            Sets
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={exercise.sets}
                            onChange={(e) =>
                              handleExerciseChange(exercise.id, 'sets', e.target.value)
                            }
                            className="block w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="3"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-gray-600">
                            Reps
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={exercise.reps}
                            onChange={(e) =>
                              handleExerciseChange(exercise.id, 'reps', e.target.value)
                            }
                            className="block w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            placeholder="10"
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
                      : 'Create workout'}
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
              <h2 className="text-lg font-semibold text-gray-900">Workout list</h2>
              {loading && (
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Loading...
                </span>
              )}
            </div>

            {!loading && workouts.length === 0 && (
              <p className="text-sm text-gray-500">
                No workouts found. Create the first one using the form.
              </p>
            )}

            {workouts.length > 0 && (
              <div className="space-y-3">
                {workouts.map((workout) => (
                  <div
                    key={workout.id}
                    className="rounded-lg border border-gray-200 p-4"
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          {workout.name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          Assigned to: {getStudentName(workout.student_id)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleEdit(workout)}
                          className="text-indigo-600 hover:text-indigo-800"
                        >
                          Edit
                        </button>
                        <span className="text-gray-300">|</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(workout.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {workout.description && (
                      <p className="mb-3 text-xs text-gray-700">
                        {workout.description}
                      </p>
                    )}

                    {workout.exercises.length > 0 && (
                      <div>
                        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Exercises
                        </h4>
                        <ul className="space-y-1">
                          {workout.exercises.map((exercise) => (
                            <li
                              key={exercise.id}
                              className="flex items-center justify-between text-xs text-gray-800"
                            >
                              <span>{exercise.name}</span>
                              <span className="text-gray-500">
                                {exercise.sets != null ? `${exercise.sets} sets` : '-'}{' '}
                                {exercise.reps != null ? `× ${exercise.reps} reps` : ''}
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

