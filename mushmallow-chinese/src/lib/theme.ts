export const THEME_KEY = "mushmallow-chinese:theme";

/** Runs before first paint so the page never flashes the wrong theme. Follows the device until the user chooses. */
export const PREPAINT_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")})()`;

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
}

export const isDark = () => document.documentElement.classList.contains("dark");

export function subscribeDark(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
