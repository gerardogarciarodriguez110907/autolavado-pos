// Estado de la sesión del usuario en el navegador.
let currentUser = null;

export const session = {
  get user() {
    return currentUser;
  },
  set(user) {
    currentUser = user;
  },
  clear() {
    currentUser = null;
  },
  homePath() {
    if (!currentUser) return '/login';
    return currentUser.role === 'admin' ? '/admin/corte' : '/venta';
  },
};
