// In-memory state store (NEVER store roles, permissions, or auth tokens in localStorage!)
const state = {
  me: null,
  activeAssociationId: null,
};

export function setMe(me) {
  state.me = me;
  const scoped = me?.associations || [];
  const isGlobal = Boolean(me?.permissions?.includes('VERIFICATION_DECIDE') || me?.permissions?.includes('USER_MANAGE'));
  if (isGlobal) {
    if (state.activeAssociationId && state.activeAssociationId !== 'ALL' && !scoped.some((a) => a.id === state.activeAssociationId)) {
      state.activeAssociationId = 'ALL';
    }
    if (!state.activeAssociationId) state.activeAssociationId = 'ALL';
  } else {
    if (scoped.length && !scoped.some((a) => a.id === state.activeAssociationId)) {
      state.activeAssociationId = scoped[0].id;
    }
    if (!scoped.length) state.activeAssociationId = null;
  }
}

export function clearSession() {
  state.me = null;
  state.activeAssociationId = null;
}

export function getMe() {
  return state.me;
}

export function getActiveAssociationId() {
  return state.activeAssociationId === 'ALL' ? null : state.activeAssociationId;
}

export function getActiveScopeRaw() {
  return state.activeAssociationId;
}

export function getActiveAssociationName() {
  if (!state.activeAssociationId || state.activeAssociationId === 'ALL') return 'All Divisions';
  return state.me?.associations?.find((a) => a.id === state.activeAssociationId)?.name || 'Association';
}

export function setActiveAssociationId(id) {
  state.activeAssociationId = id;
}

export function hasPermission(code) {
  return Boolean(state.me?.permissions?.includes(code));
}

export function hasRole(code) {
  return Boolean(state.me?.roles?.includes(code));
}

export function isVerified() {
  return state.me?.verificationStatus === 'VERIFIED';
}
