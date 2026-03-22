let refreshAuth = null;
let registering = false;

export const setAuthRefresh = (fn) => {
  refreshAuth = fn;
};

export const triggerAuthRefresh = () => {
  if (refreshAuth) refreshAuth();
};

export const setRegisteringFlag = (val) => {
  registering = val;
};

export const getRegisteringFlag = () => registering;