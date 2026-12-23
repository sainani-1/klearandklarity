import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Room, RoomEvent, Track } from 'livekit-client'
import api from '../lib/api'
import { Alert } from '../components/Feedback'

const initials = (name = 'Guest') => name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()

function VideoTile({ participant, featured = false }) {
  const holder = useRef(null)
  const screenPublication = participant.getTrackPublication?.(Track.Source.ScreenShare)
  const cameraPublication = participant.getTrackPublication?.(Track.Source.Camera)
  const publication = screenPublication?.track ? screenPublication : cameraPublication?.track ? cameraPublication : [...participant.videoTrackPublications.values()].find(item => item.track)
  const isScreenShare = publication?.source === Track.Source.ScreenShare
  useEffect(() => {
    if (!holder.current || !publication?.track) return undefined
    const video = publication.track.attach()
    video.className = 'h-full w-full object-cover'
    holder.current.replaceChildren(video)
    return () => { publication.track.detach(video); video.remove() }
  }, [publication])
  const name = participant.name || participant.identity
  return <article className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#172033] shadow-xl ${featured ? 'min-h-[28rem] lg:col-span-2' : 'min-h-[12rem]'}`}>
    <div ref={holder} className="absolute inset-0" />
    {!publication?.track && <div className="absolute inset-0 flex items-center justify-center"><div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-600 text-2xl font-bold text-white shadow-lg">{initials(name)}</div></div>}
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/80 to-transparent px-4 pb-3 pt-12"><div><p className="font-semibold text-white">{name}</p><p className="text-xs text-slate-300">{participant.isLocal ? 'You' : 'Participant'}</p></div><span className="rounded-lg bg-black/50 px-2 py-1 text-xs text-slate-200">🎙️</span></div>
    {featured && <span className="absolute left-3 top-3 rounded-lg bg-black/50 px-2.5 py-1 text-xs font-semibold text-white">Main speaker</span>}
    {isScreenShare && <span className="absolute left-3 top-3 rounded-lg bg-cyan-500/80 px-2.5 py-1 text-xs font-semibold text-slate-950">Screen share</span>}
  </article>
}

function SidePanel({ tab, participants, messages, draft, setDraft, sendMessage, onClose, isHost, onParticipantCommand }) {
  return <aside className="flex h-full w-full flex-col bg-[#101827] lg:w-[21rem] lg:border-l lg:border-white/10">
    <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><h2 className="font-bold text-white">{tab === 'chat' ? 'Meeting chat' : 'Participants'}</h2><button onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white">×</button></div>
    {tab === 'chat' ? <><div className="flex-1 space-y-3 overflow-y-auto p-4">{messages.length === 0 ? <p className="mt-8 text-center text-sm text-slate-500">Messages sent during the meeting will appear here.</p> : messages.map((message, index) => <div key={`${message.from}-${index}`}><p className="text-xs font-semibold text-cyan-300">{message.from}</p><p className="mt-1 rounded-xl rounded-tl-none bg-white/10 px-3 py-2 text-sm text-slate-200">{message.text}</p></div>)}</div><form onSubmit={sendMessage} className="border-t border-white/10 p-3"><div className="flex gap-2"><input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Write a message..." className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400" /><button className="rounded-xl bg-cyan-500 px-3 text-sm font-bold text-slate-950">Send</button></div></form></> : <div className="space-y-2 overflow-y-auto p-4">{participants.map(person => <div key={person.identity} className="rounded-xl bg-white/[0.03] px-3 py-2.5"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/30 text-xs font-bold text-indigo-200">{initials(person.name || person.identity)}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{person.name || person.identity}{person.isLocal ? ' (You)' : ''}</p><p className="text-xs text-slate-500">{person.isLocal ? 'You' : 'Participant'}</p></div><span className="text-xs text-slate-400">🎙️</span></div>{isHost && !person.isLocal && <div className="mt-2 flex gap-1.5"><button onClick={() => onParticipantCommand(person.identity, 'mute')} className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/15">Mute</button><button onClick={() => onParticipantCommand(person.identity, 'camera-off')} className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/15">Stop camera</button><button onClick={() => onParticipantCommand(person.identity, 'remove')} className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/25">Remove</button></div>}</div>)}</div>}
  </aside>
}

function HostControls({ locked, setLocked, allowChat, setAllowChat, allowReactions, setAllowReactions, allowScreenShare, setAllowScreenShare, chatMode, onChatMode, onMuteAll, onStopAll, onClose }) {
  const Toggle = ({ label, checked, onChange }) => <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-3 text-sm text-slate-200"><span>{label}</span><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="h-4 w-4 accent-cyan-400" /></label>
  return <aside className="flex h-full w-full flex-col bg-[#101827] lg:w-[21rem] lg:border-l lg:border-white/10"><div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Host tools</p><h2 className="font-bold text-white">Session controls</h2></div><button onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white">×</button></div><div className="space-y-3 overflow-y-auto p-4"><button onClick={() => setLocked(!locked)} className={`w-full rounded-xl px-4 py-3 text-left text-sm font-semibold ${locked ? 'bg-rose-500/20 text-rose-200' : 'bg-emerald-500/15 text-emerald-200'}`}>{locked ? '🔒 Meeting locked' : '🔓 Lock meeting'}</button><p className="px-1 pt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Participant permissions</p><Toggle label="Allow meeting chat" checked={allowChat} onChange={setAllowChat} /><label className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-3 text-sm text-slate-200">Chat mode<select value={chatMode} onChange={event => onChatMode(event.target.value)} className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1 text-xs text-white"><option value="ALL">Everyone</option><option value="ADMIN_ONLY">Admin only</option><option value="DISABLED">Disabled</option></select></label><Toggle label="Allow reactions" checked={allowReactions} onChange={setAllowReactions} /><Toggle label="Allow screen sharing" checked={allowScreenShare} onChange={setAllowScreenShare} /><button onClick={onMuteAll} className="mt-3 w-full rounded-xl border border-white/10 px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5">🔇 Mute everyone</button><button onClick={onStopAll} className="w-full rounded-xl border border-white/10 px-4 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5">🙈 Stop all cameras</button><p className="pt-3 text-xs leading-5 text-slate-500">Permission changes are synchronized live to connected participants.</p></div></aside>
}

export default function Meeting() {
  const { meetingId } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [participants, setParticipants] = useState([])
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [panel, setPanel] = useState(null)
  const [error, setError] = useState('')
  const [connecting, setConnecting] = useState(true)
  const [muted, setMuted] = useState(true)
  const [camera, setCamera] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [view, setView] = useState('gallery')
  const [locked, setLocked] = useState(false)
  const [allowChat, setAllowChat] = useState(true)
  const [allowReactions, setAllowReactions] = useState(true)
  const [allowScreenShare, setAllowScreenShare] = useState(true)
  const [isHost, setIsHost] = useState(false)
  const [chatMode, setChatMode] = useState('ALL')
  const [hostIdentity, setHostIdentity] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [connectAttempt, setConnectAttempt] = useState(0)

  useEffect(() => {
    let active = true; let current
    const connect = async () => {
      try {
        const { data } = await api.post(`/awareness/meetings/${meetingId}/token`)
        current = new Room({ adaptiveStream: true, dynacast: true })
        const refresh = () => active && setParticipants([current.localParticipant, ...current.remoteParticipants.values()])
        current.on(RoomEvent.ParticipantConnected, refresh).on(RoomEvent.ParticipantDisconnected, refresh).on(RoomEvent.TrackSubscribed, refresh).on(RoomEvent.TrackUnsubscribed, refresh).on(RoomEvent.LocalTrackPublished, refresh).on(RoomEvent.LocalTrackUnpublished, refresh).on(RoomEvent.ActiveSpeakersChanged, refresh)
        current.on(RoomEvent.DataReceived, payload => { try { const message = JSON.parse(new TextDecoder().decode(payload)); if (message.type === 'chat') setMessages(previous => [...previous, message]); if (message.type === 'host-command' && message.action === 'chat-mode') setChatMode(message.mode); if (message.type === 'host-command' && message.action === 'mute') { current.localParticipant.setMicrophoneEnabled(false); setMuted(true) }; if (message.type === 'host-command' && message.action === 'camera-off') { current.localParticipant.setCameraEnabled(false); setCamera(false) }; if (message.type === 'participant-command' && message.target === current.localParticipant.identity) { if (message.action === 'mute') { current.localParticipant.setMicrophoneEnabled(false); setMuted(true) }; if (message.action === 'camera-off') { current.localParticipant.setCameraEnabled(false); setCamera(false) }; if (message.action === 'remove') current.disconnect() } } catch { /* ignore non-chat data */ } })
        await current.connect(data.url, data.token)
        if (!active) return current.disconnect()
        setRoom(current); setIsHost(data.host === 'true'); setChatMode(data.chatMode || 'ALL'); setHostIdentity(data.hostIdentity || ''); setSessionId(data.sessionId || ''); refresh(); setConnecting(false)
      } catch (err) { if (active) { setError(err.response?.data?.message ?? err.message ?? 'Could not connect to this meeting.'); setConnecting(false) } }
    }
    connect(); return () => { active = false; current?.disconnect() }
  }, [meetingId, connectAttempt])

  const leave = () => { room?.disconnect(); navigate('/awareness') }
  const toggleMute = async () => { if (!room) return; await room.localParticipant.setMicrophoneEnabled(muted); setMuted(!muted) }
  const toggleCamera = async () => { if (!room) return; await room.localParticipant.setCameraEnabled(!camera); setCamera(!camera) }
  const toggleShare = async () => { if (!room || !allowScreenShare) return; await room.localParticipant.setScreenShareEnabled(!sharing); setSharing(!sharing) }
  const sendMessage = async event => { event.preventDefault(); if (!room || !draft.trim() || !allowChat || chatMode === 'DISABLED' || (chatMode === 'ADMIN_ONLY' && !isHost)) return; const message = { type: 'chat', from: room.localParticipant.name || 'You', text: draft.trim() }; const options = { reliable: true }; if (chatMode === 'ADMIN_ONLY' && hostIdentity && !isHost) options.destinationIdentities = [hostIdentity]; await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(message)), options); setMessages(previous => [...previous, message]); setDraft('') }
  const sendHostCommand = async action => { if (!room || !isHost) return; const payload = new TextEncoder().encode(JSON.stringify({ type: 'host-command', action })); await room.localParticipant.publishData(payload, { reliable: true }); if (action === 'mute') { await room.localParticipant.setMicrophoneEnabled(false); setMuted(true) } if (action === 'camera-off') { await room.localParticipant.setCameraEnabled(false); setCamera(false) } }
  const sendParticipantCommand = async (target, action) => { if (!room || !isHost) return; await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'participant-command', target, action })), { reliable: true, destinationIdentities: [target] }) }
  const updateChatMode = async mode => { if (!room || !isHost) return; setChatMode(mode); await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'host-command', action: 'chat-mode', mode })), { reliable: true }); if (sessionId) await api.put(`/admin/awareness/sessions/${sessionId}/chat-mode`, { chatMode: mode }) }
  const retry = () => { setError(''); setConnecting(true); setConnectAttempt(previous => previous + 1) }
  const gridClass = participants.length <= 1 ? 'grid-cols-1' : participants.length <= 4 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2 xl:grid-cols-3'

  return <div className="min-h-[calc(100vh-4.5rem)] bg-[#080d17] text-white"><header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#0d1524] px-4 sm:px-7"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-600 font-black text-slate-950">KK</div><div><p className="font-bold">Klearity Live</p><p className="text-[11px] text-slate-500">Awareness session</p></div></div><div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Secure room <span className="mx-1 text-slate-700">•</span> {participants.length} joined</div><button onClick={leave} className="rounded-xl border border-rose-400/30 px-3 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/10">Leave</button></header>
    {error ? <div className="mx-auto max-w-2xl px-4 py-12"><Alert tone="error"><p>{error}</p><button onClick={retry} className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950">Retry connection</button></Alert></div> : connecting ? <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center text-slate-400"><div className="text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" /><p className="mt-4 text-sm">Joining your room…</p></div></div> : <main className="flex min-h-[calc(100vh-10.5rem)]"><section className="min-w-0 flex-1 p-3 sm:p-5"><div className={`grid h-full content-center gap-3 ${gridClass}`}>{participants.map((participant, index) => <VideoTile key={participant.identity} participant={participant} featured={view === 'speaker' && index === 0} />)}</div></section>{panel === 'chat' && <SidePanel tab="chat" participants={participants} messages={messages} draft={draft} setDraft={setDraft} sendMessage={sendMessage} onClose={() => setPanel(null)} />}{panel === 'people' && <SidePanel tab="people" participants={participants} messages={messages} draft={draft} setDraft={setDraft} sendMessage={sendMessage} isHost={isHost} onParticipantCommand={sendParticipantCommand} onClose={() => setPanel(null)} />}{panel === 'host' && isHost && <HostControls locked={locked} setLocked={setLocked} allowChat={allowChat} setAllowChat={setAllowChat} chatMode={chatMode} onChatMode={updateChatMode} allowReactions={allowReactions} setAllowReactions={setAllowReactions} allowScreenShare={allowScreenShare} setAllowScreenShare={setAllowScreenShare} onMuteAll={() => sendHostCommand('mute')} onStopAll={() => sendHostCommand('camera-off')} onClose={() => setPanel(null)} />}</main>}
    <footer className="sticky bottom-0 flex flex-wrap items-center justify-center gap-2 border-t border-white/10 bg-[#0d1524]/95 px-3 py-3 backdrop-blur-xl sm:gap-3"><button onClick={toggleMute} className={`control-btn ${muted ? 'control-off' : ''}`}>{muted ? '🎙️' : '🔊'}<span>{muted ? 'Unmute' : 'Mute'}</span></button><button onClick={toggleCamera} className={`control-btn ${!camera ? 'control-off' : ''}`}>{camera ? '📹' : '📷'}<span>{camera ? 'Camera off' : 'Camera'}</span></button><button onClick={toggleShare} disabled={!allowScreenShare} className={`control-btn ${sharing ? 'control-active' : ''}`}>🖥️<span>{sharing ? 'Stop share' : 'Share'}</span></button><button onClick={() => setPanel(panel === 'people' ? null : 'people')} className="control-btn">👥<span>People</span></button><button onClick={() => allowChat && setPanel(panel === 'chat' ? null : 'chat')} className="control-btn">💬<span>Chat</span></button><button onClick={() => setView(view === 'gallery' ? 'speaker' : 'gallery')} className="control-btn">▦<span>{view === 'gallery' ? 'Speaker' : 'Gallery'}</span></button>{isHost && <button onClick={() => setPanel(panel === 'host' ? null : 'host')} className="control-btn control-host">⚙<span>Host</span></button>}</footer>
  </div>
}
