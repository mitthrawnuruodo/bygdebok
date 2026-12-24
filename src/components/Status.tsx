export function Loading() {
  return <p className="status loading" role="status">Laster ...</p>;
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="status" role="alert">
      <p>Kunne ikke laste innholdet.</p>
      <button type="button" onClick={onRetry}>Prøv igjen</button>
    </div>
  );
}
