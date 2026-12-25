/** A broadcast channel carries messages between the open tabs of one browser. */
const CHANNEL = 'figurism:signed-out'

/** Tells the other tabs that this user signed out. A session that only ended by itself is not announced. */
export function announceSignOut(userId: string) {
  const channel = new BroadcastChannel(CHANNEL)
  channel.postMessage(userId)
  channel.close()
}

/** Returns a function that stops listening. */
export function onSignOut(react: (userId: string) => void) {
  const channel = new BroadcastChannel(CHANNEL)
  channel.onmessage = ({ data }) => react(data)
  return () => channel.close()
}
