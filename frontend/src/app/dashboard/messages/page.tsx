'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import { conversationsAPI } from '@/lib/api'
import { Conversation, Message } from '@/types'
import { formatNaira } from '@/lib/currency'
import DashboardLayout from '@/components/layout/DashboardLayout'
import {
  MessageCircle,
  Send,
  Search,
  Check,
  CheckCheck,
  Building2,
  RefreshCw
} from 'lucide-react'

interface ConversationParticipant {
  id: number;
  name: string;
}

interface ConversationMessage {
  id: string;
  senderId: string;
  content: string;
  timestamp: string;
  read: boolean;
}

interface ConversationView {
  id: string;
  participants: ConversationParticipant[];
  property: { title: string; price?: number };
  lastMessage?: ConversationMessage;
  unreadCount: number;
  archived: boolean;
}

const toConversationMessage = (message: Message): ConversationMessage => ({
  id: message.id,
  senderId: String(message.sender),
  content: message.content,
  timestamp: message.created_at,
  read: message.is_read,
})

const toConversationView = (conversation: Conversation, currentUserId?: number): ConversationView => ({
  id: conversation.id,
  participants: conversation.participants
    .filter(participant => participant.id !== currentUserId)
    .map(participant => ({
      id: participant.id,
      name: [participant.first_name, participant.last_name].filter(Boolean).join(' ') || participant.username,
    })),
  property: {
    title: conversation.listing?.title || conversation.subject,
    price: conversation.listing?.price,
  },
  lastMessage: conversation.latest_message ? toConversationMessage(conversation.latest_message) : undefined,
  unreadCount: conversation.unread_count,
  archived: conversation.is_archived,
})

export default function MessagesPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const router = useRouter()
  const [conversations, setConversations] = useState<ConversationView[]>([])
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, ConversationMessage[]>>({})
  const [newMessage, setNewMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread' | 'archived'>('all')
  const [showSidebar, setShowSidebar] = useState(false)
  const [conversationsLoading, setConversationsLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [conversationsError, setConversationsError] = useState<string | null>(null)
  const [messagesError, setMessagesError] = useState<string | null>(null)
  const [conversationsReload, setConversationsReload] = useState(0)
  const [messagesReload, setMessagesReload] = useState(0)

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      router.replace('/auth/login')
      return
    }

    let active = true
    setConversationsLoading(true)
    setConversationsError(null)
    conversationsAPI.getConversations()
      .then(data => {
        if (!active) return
        const loadedConversations = data.map(conversation => toConversationView(conversation, user?.id))
        setConversations(loadedConversations)
        setSelectedConversationId(currentId =>
          currentId && loadedConversations.some(conversation => conversation.id === currentId)
            ? currentId
            : loadedConversations[0]?.id ?? null
        )
      })
      .catch(error => {
        console.error('Failed to load conversations:', error)
        if (!active) return
        setConversationsError(
          axios.isAxiosError(error) && typeof error.message === 'string'
            ? error.message
            : 'Could not load your conversations. Please try again.'
        )
      })
      .finally(() => {
        if (active) setConversationsLoading(false)
      })

    return () => {
      active = false
    }
  }, [authLoading, isAuthenticated, router, user?.id, conversationsReload])

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages({})
      return
    }

    let active = true
    setMessagesLoading(true)
    setMessagesError(null)
    conversationsAPI.getMessages(selectedConversationId)
      .then(data => {
        if (!active) return
        setMessages(previous => ({
          ...previous,
          [selectedConversationId]: data.map(toConversationMessage),
        }))
        setConversations(previous => previous.map(conversation =>
          conversation.id === selectedConversationId
            ? { ...conversation, unreadCount: 0 }
            : conversation
        ))
      })
      .catch(error => {
        console.error('Failed to load messages:', error)
        if (!active) return
        setMessagesError(
          axios.isAxiosError(error) && typeof error.message === 'string'
            ? error.message
            : 'Could not load messages. Please try again.'
        )
      })
      .finally(() => {
        if (active) setMessagesLoading(false)
      })

    return () => {
      active = false
    }
  }, [selectedConversationId, messagesReload])

  const selectedConversation = conversations.find(c => c.id === selectedConversationId)
  const selectedParticipantName = selectedConversation?.participants[0]?.name || 'Conversation'
  const selectedParticipantInitials = selectedParticipantName.split(' ').map(part => part[0]).join('')
  const conversationMessages = selectedConversationId ? messages[selectedConversationId] || [] : []
  const filteredConversations = conversations.filter(conversation => {
    const matchesSearch = conversation.participants.some(p =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    ) || conversation.property.title.toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesFilter = filter === 'all' || 
                         (filter === 'unread' && conversation.unreadCount > 0) ||
                         (filter === 'archived' && conversation.archived)
    
    return matchesSearch && matchesFilter
  })

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      })
    } else if (diffInHours < 168) // Less than a week
    {
      return date.toLocaleDateString('en-US', { weekday: 'short' })
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      })
    }
  }

  const sendMessage = async () => {
    const content = newMessage.trim()
    if (!content || !selectedConversationId || sending) return

    setSending(true)
    setMessagesError(null)
    try {
      const sentMessage = await conversationsAPI.sendMessage(selectedConversationId, { content })
      const message = toConversationMessage(sentMessage)
      setMessages(previous => ({
        ...previous,
        [selectedConversationId]: [...(previous[selectedConversationId] || []), message],
      }))
      setConversations(previous => previous.map(conversation =>
        conversation.id === selectedConversationId
          ? { ...conversation, lastMessage: message, unreadCount: 0 }
          : conversation
      ))
      setNewMessage('')
    } catch (error) {
      console.error('Failed to send message:', error)
      setMessagesError(
        axios.isAxiosError(error) && typeof error.message === 'string'
          ? error.message
          : 'Could not send your message. Please try again.'
      )
    } finally {
      setSending(false)
    }
  }

  const ConversationItem = ({ conversation, onSelect }: { conversation: ConversationView, onSelect: () => void }) => {
    const agent = conversation.participants[0]
    const isSelected = conversation.id === selectedConversationId
    const hasUnread = conversation.unreadCount > 0
    const initials = agent?.name.split(' ').map(part => part[0]).join('') || 'XL'

    return (
      <button
        type="button"
        onClick={onSelect}
        className={`w-full text-left p-3 md:p-4 border-b border-gray-100 transition-colors hover:bg-gray-50 ${
          isSelected ? 'bg-emerald-50 border-r-2 border-r-emerald-500' : ''
        }`}
      >
        <div className="flex items-start space-x-2 md:space-x-3">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
              {initials}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
              <h3 className={`text-sm md:text-sm font-medium truncate ${hasUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                {agent?.name || 'Conversation'}
              </h3>
              <div className="flex items-center space-x-1 md:space-x-2 ml-2 flex-shrink-0">
                {hasUnread && (
                  <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                )}
                <span className="text-xs text-gray-500">
                  {conversation.lastMessage ? formatTime(conversation.lastMessage.timestamp) : ''}
                </span>
              </div>
            </div>

            {/* Property */}
            <div className="flex items-center text-xs text-gray-500 mb-1 md:mb-2">
              <Building2 className="h-3 w-3 mr-1 flex-shrink-0" />
              <span className="truncate">{conversation.property.title}</span>
              <span className="mx-1 hidden md:inline">•</span>
              {conversation.property.price ? (
                <>
                  <span className="mx-1 hidden md:inline">•</span>
                  <span className="hidden md:inline">{formatNaira(conversation.property.price)}</span>
                </>
              ) : null}
            </div>

            {/* Last Message */}
            <p className={`text-sm truncate ${hasUnread ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
              {conversation.lastMessage?.senderId === String(user?.id) ? 'You: ' : ''}
              {conversation.lastMessage?.content || 'No messages yet'}
            </p>
          </div>
        </div>
      </button>
    )
  }

  const MessageBubble = ({ message, isOwn }: { message: ConversationMessage, isOwn: boolean }) => {
    return (
      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3 md:mb-4`}>
        <div
          className={`max-w-[280px] md:max-w-xs lg:max-w-md px-3 md:px-4 py-2 md:py-2 rounded-lg ${
            isOwn
              ? 'bg-emerald-600 text-white'
              : 'bg-gray-100 text-gray-900'
          }`}
        >
          <p className="text-sm md:text-sm leading-relaxed">{message.content}</p>
          <div className={`flex items-center justify-end mt-1 space-x-1 ${
            isOwn ? 'text-emerald-100' : 'text-gray-500'
          }`}>
            <span className="text-xs">{formatTime(message.timestamp)}</span>
            {isOwn && (
              message.read ? (
                <CheckCheck className="h-3 w-3" />
              ) : (
                <Check className="h-3 w-3" />
              )
            )}
          </div>
        </div>
      </div>
    )
  }

  if (authLoading) {
    return (
      <DashboardLayout>
        <p className="p-8 text-center text-gray-600" role="status">Loading your account…</p>
      </DashboardLayout>
    )
  }

  if (!isAuthenticated) return null

  return (
    <DashboardLayout>
      <div className="space-y-6 relative">
        {/* Mobile Sidebar Toggle - Outside chat card */}
        <div className="md:hidden absolute z-10">
          <button
            type="button"
            aria-label={showSidebar ? 'Close conversations' : 'Open conversations'}
            aria-expanded={showSidebar}
            onClick={() => setShowSidebar(!showSidebar)}
            className="p-2 bg-emerald-800 text-white rounded-lg shadow-lg hover:bg-emerald-900 transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
          </button>
        </div>
        {/* Header */}
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <div>
            <h1 className="text-2xl md:text-2xl font-bold text-gray-900">Messages</h1>
            <p className="mt-1 text-sm text-gray-500">
              Communicate with agents and manage your property inquiries
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
              <span className="hidden sm:inline">{conversations.filter(c => c.unreadCount > 0).length} unread</span>
              <span className="sm:hidden">{conversations.filter(c => c.unreadCount > 0).length}</span>
            </div>
          </div>
        </div>

        {/* Messages Interface */}
        <div className="h-[calc(100vh-200px)] bg-white rounded-xl border border-gray-200 overflow-hidden relative">
          {/* Conversations Sidebar */}
          <div className={`${
            showSidebar ? 'translate-x-0' : '-translate-x-full'
          } md:translate-x-0 fixed md:static inset-y-0 left-0 z-20 w-80 md:w-1/3 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out overflow-y-auto`}>
            {/* Header */}
            <div className="p-4 border-b border-gray-200 bg-white sticky top-16 md:top-0 z-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    aria-label="Close conversations"
                    onClick={() => setShowSidebar(false)}
                    className="md:hidden p-2 text-gray-400 hover:text-emerald-600 transition-colors"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  aria-label="Search conversations"
                  type="text"
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center space-x-1 mt-3 overflow-x-auto">
                {([
                  { key: 'all', label: 'All' },
                  { key: 'unread', label: 'Unread' },
                  { key: 'archived', label: 'Archived' }
                ] as const).map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setFilter(tab.key)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                      filter === tab.key
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'text-gray-600 hover:text-emerald-600'
                    }`}
                  >
                    {tab.label}
                    {tab.key === 'unread' && conversations.filter(c => c.unreadCount > 0).length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 bg-emerald-500 text-white text-xs rounded-full">
                        {conversations.filter(c => c.unreadCount > 0).length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 pt-16 md:pt-0">
              {conversationsLoading ? (
                <p className="p-6 text-sm text-gray-600" role="status">Loading conversations…</p>
              ) : conversationsError ? (
                <div className="p-6 text-sm text-red-800" role="alert">
                  <p>{conversationsError}</p>
                  <button
                    type="button"
                    onClick={() => setConversationsReload(value => value + 1)}
                    className="mt-2 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              ) : filteredConversations.length > 0 ? (
                filteredConversations.map(conversation => (
                  <ConversationItem 
                    key={conversation.id} 
                    conversation={conversation} 
                    onSelect={() => {
                      setSelectedConversationId(conversation.id)
                      if (conversation.unreadCount > 0) {
                        setConversations(previous => previous.map(current =>
                          current.id === conversation.id ? { ...current, unreadCount: 0 } : current
                        ))
                      }
                      setShowSidebar(false) // Close sidebar on mobile after selection
                    }}
                  />
                ))
              ) : (
                <div className="p-8 text-center">
                  <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-sm font-medium text-gray-900 mb-1">No conversations</h3>
                  <p className="text-sm text-gray-500">
                    {searchQuery ? 'No conversations match your search.' : 'Conversations with the team will appear here when available.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Overlay */}
          {showSidebar && (
            <div 
              className="md:hidden fixed inset-0 backdrop-blur-sm bg-white/20 z-10"
              onClick={() => setShowSidebar(false)}
            />
          )}

          {/* Chat Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-3 md:p-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 md:space-x-3 min-w-0 flex-1">
                      <div className="relative flex-shrink-0">
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {selectedParticipantInitials}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-gray-900 text-sm md:text-base truncate">
                          {selectedParticipantName}
                        </h3>
                        <div className="flex items-center text-xs md:text-sm text-gray-500">
                          <Building2 className="h-3 w-3 mr-1 flex-shrink-0" />
                          <span className="truncate">{selectedConversation.property.title}</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 md:space-y-4">
                  {messagesLoading ? (
                    <p className="text-sm text-gray-600" role="status">Loading messages…</p>
                  ) : messagesError ? (
                    <div className="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">
                      <p>{messagesError}</p>
                      <button
                        type="button"
                        onClick={() => setMessagesReload(value => value + 1)}
                        className="mt-2 font-semibold underline"
                      >
                        Try again
                      </button>
                    </div>
                  ) : conversationMessages.length === 0 ? (
                    <p className="text-sm text-gray-600">No messages in this conversation yet.</p>
                  ) : conversationMessages.map(message => (
                    <MessageBubble 
                      key={message.id} 
                      message={message} 
                      isOwn={message.senderId === String(user?.id)}
                    />
                  ))}
                </div>

                {/* Message Input */}
                <div className="p-3 md:p-4 border-t border-gray-200">
                  <form
                    className="flex items-center space-x-2"
                    onSubmit={event => {
                      event.preventDefault()
                      void sendMessage()
                    }}
                  >
                    <div className="flex-1 relative min-w-0">
                      <input
                        aria-label="Type a message"
                        type="text"
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="w-full px-3 md:px-4 py-2 md:py-3 text-sm md:text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      type="submit"
                      aria-label="Send message"
                      disabled={!newMessage.trim() || sending}
                      className="p-2 md:p-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                    >
                      {sending
                        ? <RefreshCw className="h-4 w-4 md:h-5 md:w-5 animate-spin" />
                        : <Send className="h-4 w-4 md:h-5 md:w-5" />}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center">
                  <MessageCircle className="h-12 w-12 md:h-16 md:w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">Select a conversation</h3>
                  <p className="text-sm md:text-base text-gray-600">Choose a conversation from the sidebar to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
