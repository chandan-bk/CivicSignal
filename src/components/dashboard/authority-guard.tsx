import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AuthorityGuardCard({
  isSignedIn,
  currentRole,
}: {
  isSignedIn: boolean;
  currentRole?: string;
}) {
  return (
    <Card className="mx-auto max-w-xl border-amber-500/30 bg-[#121a17]">
      <CardHeader>
        <div className="flex items-center gap-2 text-amber-400">
          <ShieldAlert className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Restricted Authority Area
          </span>
        </div>
        <CardTitle className="text-lg pt-1">
          Administrator or Department Officer Role Required
        </CardTitle>
        <CardDescription>
          {isSignedIn
            ? `Your current role (${currentRole}) is scoped to Citizen capabilities. Municipal dispatch, city-wide analytics, and duplicate review are restricted to authorized personnel.`
            : "Please sign in with an Administrator or Department Officer account to access the CivicSignal Command Center."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href="/login">
            {isSignedIn ? "Switch Account / Sign In" : "Sign In"}
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/citizen">Go to Citizen Portal</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
