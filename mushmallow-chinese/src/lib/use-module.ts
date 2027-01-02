import { useEffect, useState } from "react";

/** Large data, loaded after the page itself. `load` must not change between renders. null until it arrives. */
export function useModule<T>(load: () => Promise<T>): T | null {
  const [module, setModule] = useState<{ value: T } | null>(null);
  useEffect(() => {
    let active = true;
    void load().then((value) => {
      if (active) setModule({ value });
    });
    return () => {
      active = false;
    };
  }, [load]);
  return module && module.value;
}
