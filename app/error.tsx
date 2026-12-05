"use client";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-xl mx-auto px-4 py-20 animate-fade-up" role="alert">
      <EmptyState
        icon={<TriangleAlert size={22} aria-hidden />}
        title="Algo deu errado"
        description={error.message || "Ocorreu um erro inesperado. Tente novamente."}
        action={<Button onClick={reset}>Tentar novamente</Button>}
      />
    </div>
  );
}
