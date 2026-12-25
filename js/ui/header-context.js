export function getAccountInitial(user) {
  const displayName = user?.displayName?.trim();
  const emailName = user?.email?.split('@')[0]?.trim();
  return (displayName || emailName || 'Admin').charAt(0).toUpperCase();
}
