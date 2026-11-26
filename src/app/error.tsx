"use client";
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="not-found"><span className="eyebrow">SOMETHING WENT WRONG</span><h1>We hit a small bump.</h1><p>Your work is safe. Try loading this page again.</p><button className="button-primary" onClick={()=>reset()}>Try again</button></main>}
