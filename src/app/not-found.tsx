import Link from 'next/link'
 
export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-lg text-muted-foreground mt-2">This page could not be found.</p>
      <Link href="/" className="mt-6 text-primary hover:underline">
        Go back home
      </Link>
    </div>
  )
}
