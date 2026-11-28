import { useEffect, useMemo, useState } from 'react';
import { createTimedFlag } from './timed-flag.ts';

/** `[on, show, hide]`: on for `ms` after show(); the timer is cleared on unmount. */
export function useTimedFlag(ms: number): [boolean, () => void, () => void] {
  const [on, setOn] = useState(false);
  const flag = useMemo(() => createTimedFlag(setOn, ms), [ms]);
  useEffect(() => () => flag.cancel(), [flag]);
  return [
    on,
    flag.show,
    () => {
      flag.cancel();
      setOn(false);
    },
  ];
}
