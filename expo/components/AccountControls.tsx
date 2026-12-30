import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { LovableAuthError, signIn, signUp, useLovableSession } from "@/lib/lovable-auth-phone";
function messageFor(error:unknown):string {
 if(!(error instanceof LovableAuthError)) return "Sign-in did not complete. Try again.";
 switch(error.code){
  case "web_preview":return "Allow pop-ups, then try signing in again.";
  case "native_module_missing":return "Install the latest app to use sign-in.";
  case "not_configured":return "Sign-in is not set up in this app yet.";
  case "network":return "Could not reach sign-in. Check your connection.";
  default:return "Sign-in did not complete. Try again.";
 }
}
export function AccountControls() {
 const router=useRouter(),session=useLovableSession();
 const [busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null);
 async function run(action:()=>Promise<unknown>){setBusy(true);setError(null);try{await action();}catch(e){setError(e);}finally{setBusy(false);}}
 if(session.status==="loading") return <View className="h-28 rounded-card bg-muted"/>;
 return <View className="gap-3"><Text className="text-sm">Reading needs no account. Sign in to post, squawk, and follow feedback. You still appear as Anonymous.</Text><Button disabled={busy} onPress={()=>void run(signIn)}>Sign in</Button><Button disabled={busy} variant="tinted" onPress={()=>void run(signUp)}>Create account</Button><Button variant="ghost" onPress={()=>router.replace("/")}>Keep reading without an account</Button>{(error??session.error)?<Text className="text-sm text-destructive">{messageFor(error??session.error)}</Text>:null}</View>;
}
