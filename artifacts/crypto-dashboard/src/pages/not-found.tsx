import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#060810] px-4">
      <Card className="w-full max-w-md border-[#1e2530] bg-[#0d1117] text-white">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold">Page not found</h1>
          </div>

          <p className="mt-4 text-sm text-gray-400">
            That page doesn’t exist or may have moved.
          </p>
          <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500">
            Return home
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
