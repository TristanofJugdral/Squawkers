import { useCallback, useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { AccountControls } from "@/components/AccountControls";
import { Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getMyActivity, saveProfile, type GetMyActivityOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { signOut, useLovableSession } from "@/lib/lovable-auth-phone";

const ISSUER=(process.env.EXPO_PUBLIC_LOVABLE_AUTH_ISSUER??"").replace(/\/+$/,"");
type Row={kind:"work";item:GetMyActivityOutput["work"][number]}|{kind:"thread";item:GetMyActivityOutput["threads"][number]};
export default function Me(){
 const session=useLovableSession(),router=useRouter(),insets=useSafeAreaInsets(),toast=useToast();
 const [activity,setActivity]=useState<GetMyActivityOutput|null>(null),[error,setError]=useState(false),[name,setName]=useState(""),[show,setShow]=useState(false),[accountURL,setAccountURL]=useState<string|null>(null);
 const signedIn=session.status==="signedIn";
 const load=useCallback(async()=>{if(!signedIn)return;try{const result=await getMyActivity();setActivity(result);setName(result.profile.displayName);setShow(result.profile.showName);setError(false);}catch{setError(true);}},[signedIn]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 useEffect(()=>{if(!ISSUER)return;fetch(`${ISSUER}/.well-known/openid-configuration`).then(r=>r.json()).then((d:{account_endpoint?:string})=>setAccountURL(typeof d.account_endpoint==="string"?d.account_endpoint:null)).catch(()=>setAccountURL(null));},[]);
 const rows:Row[]=[...(activity?.work??[]).map(item=>({kind:"work" as const,item})),...(activity?.threads??[]).map(item=>({kind:"thread" as const,item}))];
 return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":"height"}>
  <Stack.Screen options={{title:"My work",headerShown:true}}/>
  <FlatList className="flex-1 bg-background" data={rows} keyExtractor={row=>row.kind==="work"?row.item.id:row.item.postId} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{...readable,padding:16,paddingBottom:insets.bottom+32}}
   ListHeaderComponent={<View className="gap-3 mb-4">{!signedIn?<AccountControls/>:<><Text className="text-xs text-muted-foreground">Signed in as {session.user.name??session.user.email??"your account"}. Only you see this.</Text>{error&&<><Text>Your feedback could not load.</Text><Button onPress={()=>void load()}>Retry</Button></>}<Text className="text-lg font-bold">Feedback &amp; follow-ups</Text></>}</View>}
   ItemSeparatorComponent={<View className="h-3"/>}
   renderItem={({item:row})=>{const work=row.kind==="work";const postId=work?row.item.id:row.item.postId;const title=work?row.item.title:row.item.postTitle;const unread=work?row.item.unread:row.item.unreadReplies;return <Button variant="tinted" onPress={()=>router.push({pathname:"/post/[id]",params:{id:postId}})}>{`${work?"My work":"My squawks"}: ${title}${unread>0?` · ${unread} new`:""}`}</Button>;}}
   ListEmptyComponent={signedIn&&activity?<Text className="text-sm text-muted-foreground">Post your work or squawk on someone else's. New feedback and replies show up here.</Text>:signedIn?<View className="h-32 rounded-card bg-muted"/>:undefined}
   ListFooterComponent={<View className="mt-6 gap-3">{signedIn&&<>
    <Text className="text-lg font-bold">How I appear</Text><Text className="text-sm text-muted-foreground">Anonymous on posts. A number on squawks. Most people keep it that way.</Text>
    <Toggle label="Show a name" value={show} onChange={setShow}/>{show&&<Input accessibilityLabel="Name to show" placeholder="Name to show" value={name} onChangeText={setName} maxLength={40}/>}
    <Button onPress={()=>{void saveProfile({displayName:name,showName:show}).then(()=>toast.show({message:"Saved."})).catch(()=>toast.show({message:"Could not save. Try again."}));}}>Save</Button>
    {accountURL&&<Button variant="tinted" onPress={()=>void WebBrowser.openBrowserAsync(accountURL)}>Manage account</Button>}
    <Button variant="ghost" onPress={()=>{void signOut().catch(()=>toast.show({message:"Sign-out did not finish. Try again."}));}}>Sign out</Button>
    <Text className="text-xs text-muted-foreground">Deleting your account removes your sign-in. Your posts and squawks stay, still anonymous.</Text>
   </>}
   <Button variant="tinted" onPress={()=>router.push("/rules")}>Community Rules &amp; Privacy</Button></View>}/>
 </KeyboardAvoidingView>;
}
