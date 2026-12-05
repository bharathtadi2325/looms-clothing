"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="wrap py-32 text-center"><h1 className="display text-5xl">Something went wrong</h1><button onClick={reset} className="btn mt-10">Try again</button></div>;
}
