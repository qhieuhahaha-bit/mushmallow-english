/** Shown while a large part of the lessons downloads, which can take seconds on a phone. */
export const Loading = ({ children }: { children: string }) => (
  <p role="status" aria-busy className="min-h-80 text-muted-foreground">
    {children}
  </p>
);
