// Tiny hash route so the card can open the full page without a router library.
// Works in Electron dev (http://localhost) and in the packaged app (file://).

import { useCallback, useEffect, useState } from 'react';

export const GOV_OFFICES_HASH = '#/gov-offices';

export function openGovOfficesPage() {
  window.location.hash = GOV_OFFICES_HASH;
}

export function useGovOfficesRoute() {
  const [open, setOpen] = useState(() => window.location.hash === GOV_OFFICES_HASH);

  useEffect(() => {
    const onHash = () => setOpen(window.location.hash === GOV_OFFICES_HASH);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openPage = useCallback(() => openGovOfficesPage(), []);
  const closePage = useCallback(() => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setOpen(false);
    window.scrollTo(0, 0);
  }, []);

  return [open, openPage, closePage];
}
