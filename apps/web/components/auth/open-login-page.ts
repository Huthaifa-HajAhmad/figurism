/** Loads the page again instead of only changing the view, so that no table of the last user stays in memory. */
export const openLoginPage = () => window.location.assign('/login');

export const reloadPage = () => window.location.reload();
