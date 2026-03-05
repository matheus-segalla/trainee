'use client';

import { useEffect, useState, FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';

type Student = {
  id: string;
  name: string;
  email: string;
  age: number | null;
  created_at?: string;
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setEmail('');
    setAge('');
    setEditingId(null);
  };

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setError(error.message);
      setStudents([]);
    } else {
      setStudents(
        (data || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          age: s.age,
          created_at: s.created_at,
        }))
      );
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const ageValue = age ? Number(age) : null;

    if (!name.trim() || !email.trim()) {
      setError('Name and email are required.');
      setSaving(false);
      return;
    }

    if (age && Number.isNaN(ageValue)) {
      setError('Age must be a valid number.');
      setSaving(false);
      return;
    }

    if (editingId) {
      const { error } = await supabase
        .from('students')
        .update({
          name: name.trim(),
          email: email.trim(),
          age: ageValue,
        })
        .eq('id', editingId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    } else {
      const { error } = await supabase.from('students').insert({
        name: name.trim(),
        email: email.trim(),
        age: ageValue,
      });

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    resetForm();
    fetchStudents();
  };

  const handleEdit = (student: Student) => {
    setEditingId(student.id);
    setName(student.name);
    setEmail(student.email);
    setAge(student.age != null ? String(student.age) : '');
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this student?');
    if (!confirmed) return;

    setError(null);
    const { error } = await supabase.from('students').delete().eq('id', id);

    if (error) {
      setError(error.message);
      return;
    }

    setStudents((prev) => prev.filter((s) => s.id !== id));
    if (editingId === id) {
      resetForm();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Students
          </h1>
        </header>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {editingId ? 'Edit student' : 'Add new student'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Student name"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="student@example.com"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="age"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Age
                </label>
                <input
                  id="age"
                  type="number"
                  min={0}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Optional"
                />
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
                      : 'Adding...'
                    : editingId
                      ? 'Save changes'
                      : 'Add student'}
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
              <h2 className="text-lg font-semibold text-gray-900">Student list</h2>
              {loading && (
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Loading...
                </span>
              )}
            </div>

            {!loading && students.length === 0 && (
              <p className="text-sm text-gray-500">
                No students found. Add the first one using the form.
              </p>
            )}

            {students.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th
                        scope="col"
                        className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                      >
                        Name
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                      >
                        Email
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-gray-500"
                      >
                        Age
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-2 text-right text-xs font-semibold uppercase tracking-wider text-gray-500"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {students.map((student) => (
                      <tr key={student.id}>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-900">
                          {student.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-700">
                          {student.email}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-gray-700">
                          {student.age ?? '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2 text-right text-sm">
                          <button
                            type="button"
                            onClick={() => handleEdit(student)}
                            className="mr-2 text-indigo-600 hover:text-indigo-900"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(student.id)}
                            className="text-red-600 hover:text-red-800"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

