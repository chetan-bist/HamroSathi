'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Send, Lock, Image as ImageIcon, FileText, X } from 'lucide-react'

type Message = {
  id: string
  room_id: string
  sender: string
  content: string
  media_url?: string | null
  media_type?: 'image' | 'video' | 'file' | null
  created_at: string
}

export default function PrivateChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [username, setUsername] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [roomId, setRoomId] = useState('')
  const [isJoined, setIsJoined] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!isJoined || !roomId) return

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })

      if (error) console.error('Error fetching messages:', error)
      else if (data) setMessages(data)
    }

    fetchMessages()

    const channel = supabase
      .channel(`chat_${roomId}`)
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `room_id=eq.${roomId}` 
        },
        (payload) => {
          const newMsg = payload.new as Message
          setMessages((prev) => {
            if (prev.some((msg) => msg.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isJoined, roomId])

  const handleJoinChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !receiverName.trim()) return

    const participants = [username.trim().toLowerCase(), receiverName.trim().toLowerCase()].sort()
    const generatedRoomId = `${participants[0]}_${participants[1]}`
    
    setRoomId(generatedRoomId)
    setIsJoined(true)
  }

  // Send Message with Text or Media File
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() && !selectedFile) return

    setUploading(true)
    let mediaUrl = null
    let mediaType = null

    // Yadi file (Photo/Video) select bhako cha bhane Supabase Storage ma upload garne
    if (selectedFile) {
      const fileExt = selectedFile.name.split('.').pop()
      const fileName = `${Math.random()}.${fileExt}`
      const filePath = `${roomId}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('chat-media')
        .upload(filePath, selectedFile)

      if (uploadError) {
        console.error('Error uploading file:', uploadError)
        setUploading(false)
        return
      }

      // Public URL nikalne
      const { data: publicURLData } = supabase.storage
        .from('chat-media')
        .getPublicUrl(filePath)

      mediaUrl = publicURLData.publicUrl
      if (selectedFile.type.startsWith('image/')) {
        mediaType = 'image'
      } else if (selectedFile.type.startsWith('video/')) {
        mediaType = 'video'
      } else {
        mediaType = 'file'
      }
    }

    const messageContent = newMessage
    setNewMessage('')
    setSelectedFile(null)

    const { data, error } = await supabase.from('messages').insert([
      {
        room_id: roomId,
        sender: username.trim(),
        content: messageContent,
        media_url: mediaUrl,
        media_type: mediaType,
      },
    ]).select()

    setUploading(false)

    if (error) {
      console.error('Error sending message:', error)
    } else if (data) {
      setMessages((prev) => {
        const newMsg = data[0] as Message
        if (prev.some((msg) => msg.id === newMsg.id)) return prev
        return [...prev, newMsg]
      })
    }
  }

  // Link detect garera clickable URL banaune function
  const renderMessageContent = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);
    return parts.map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline text-blue-300 hover:text-blue-100 break-all"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  }

  if (!isJoined) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-900 text-white px-4">
        <div className="w-full max-w-md rounded-2xl bg-gray-800 p-8 shadow-xl border border-gray-700">
          <div className="flex items-center gap-3 mb-6">
            <Lock className="h-8 w-8 text-indigo-400" />
            <h1 className="text-2xl font-bold">Media Chat Login</h1>
          </div>
          <form onSubmit={handleJoinChat} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tapai ko Naam</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: Chetan"
                className="w-full rounded-lg bg-gray-900 border border-gray-700 px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Kosanga kura garne?</label>
              <input
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Ex: Ram"
                className="w-full rounded-lg bg-gray-900 border border-gray-700 px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-500"
            >
              Chat Suru Garnu Hos
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-gray-800 bg-gray-900 px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-lg">
            {receiverName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-lg font-bold">{receiverName}</h1>
            <p className="text-xs text-green-400">Online</p>
          </div>
        </div>
        <div className="text-xs bg-gray-800 px-3 py-1.5 rounded-full border border-gray-700 text-indigo-300">
          User: <span className="font-semibold text-white">{username}</span>
        </div>
      </header>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isMe = msg.sender.toLowerCase() === username.trim().toLowerCase()
          return (
            <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-xs md:max-w-md rounded-2xl px-4 py-3 text-sm shadow-md space-y-2 ${
                  isMe
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-gray-800 text-gray-100 rounded-bl-none border border-gray-700'
                }`}
              >
                {/* Media Render (Image/Video) */}
                {msg.media_url && msg.media_type === 'image' && (
                  <img
                    src={msg.media_url}
                    alt="shared media"
                    className="rounded-lg max-h-60 w-object-cover cursor-pointer"
                    onClick={() => window.open(msg.media_url!, '_blank')}
                  />
                )}

                {msg.media_url && msg.media_type === 'video' && (
                  <video controls className="rounded-lg max-h-60 w-full">
                    <source src={msg.media_url} type="video/mp4" />
                    Your browser does not support the video tag.
                  </video>
                )}

                {/* Text Content with Link Support */}
                {msg.content && <p className="break-words">{renderMessageContent(msg.content)}</p>}
              </div>

              <span className="text-[10px] text-gray-500 mt-1 px-1">
                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Selected File Preview before sending */}
      {selectedFile && (
        <div className="bg-gray-900 px-4 py-2 flex items-center justify-between border-t border-gray-800">
          <div className="flex items-center gap-2 text-xs text-indigo-300">
            <ImageIcon className="h-4 w-4" />
            <span className="truncate max-w-xs">{selectedFile.name}</span>
          </div>
          <button onClick={() => setSelectedFile(null)} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Input Box & Attachment */}
      <form onSubmit={sendMessage} className="border-t border-gray-800 bg-gray-900 p-4 flex items-center gap-3">
        <label className="cursor-pointer text-gray-400 hover:text-white transition p-2">
          <ImageIcon className="h-6 w-6" />
          <input
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                setSelectedFile(e.target.files[0])
              }
            }}
          />
        </label>

        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={uploading ? "Uploading media..." : "Message lekha ya link paste garau..."}
          disabled={uploading}
          className="flex-1 rounded-xl bg-gray-950 border border-gray-700 px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
        />

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-500 shadow-lg disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  )
}