'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

// १. User Data को लागी Type Define गरिएको
interface User {
  id?: number
  name: string
  age: number
  skill: string
  created_at?: string
}

export default function Home() {
  const [name, setName] = useState<string>('')
  const [age, setAge] = useState<string>('')
  const [skill, setSkill] = useState<string>('')
  
  // TypeScript को Error हटाउन Type थपिएको छ (<User[]>)
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState<boolean>(false)

  // २. Database बाट Data तानेर ल्याउने Function
  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('id', { ascending: false })

    if (error) {
      console.error('Error fetching users:', error)
    } else {
      setUsers(data || [])
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // ३. Form Submit गर्दा Database मा Data सेभ गर्ने Function
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !age || !skill) return alert('सबै कुरा भरुहोस्!')

    setLoading(true)
    const { error } = await supabase
      .from('users')
      .insert([{ name, age: parseInt(age), skill }])

    setLoading(false)

    if (error) {
      alert('डेटा सेभ भएन: ' + error.message)
    } else {
      setName('')
      setAge('')
      setSkill('')
      fetchUsers() // डेटा सेभ भएपछि लिस्ट अपडेट गर्ने
    }
  }

  return (
    <main className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">User Entry Form</h1>

      {/* Form Section */}
      <form onSubmit={handleSubmit} className="space-y-4 mb-8 border p-4 rounded-lg shadow-sm">
        <div>
          <label className="block mb-1 font-medium">Name:</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border p-2 rounded text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter name"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">Age:</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full border p-2 rounded text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter age"
            required
          />
        </div>

        <div>
          <label className="block mb-1 font-medium">Skill:</label>
          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            className="w-full border p-2 rounded text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter skill"
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 font-medium transition"
        >
          {loading ? 'Saving...' : 'Submit'}
        </button>
      </form>

      {/* Table Section */}
      <h2 className="text-xl font-bold mb-4">Saved Users</h2>
      <div className="border rounded-lg overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 text-black">
              <th className="p-3 border-b">Name</th>
              <th className="p-3 border-b">Age</th>
              <th className="p-3 border-b">Skill</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => (
              <tr key={user.id || index} className="border-b hover:bg-gray-50">
                <td className="p-3">{user.name}</td>
                <td className="p-3">{user.age}</td>
                <td className="p-3">{user.skill}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={3} className="p-4 text-center text-gray-500">
                  कुनै डेटा भेटिएन।
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}