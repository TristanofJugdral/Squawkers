import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SegmentedControl, Toggle } from "@/components/native";
import { AccountControls } from "@/components/AccountControls";
import { SquawkButton } from "@/components/SquawkButton";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { createPost } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useLovableSession } from "@/lib/lovable-auth-phone";
export default function NewPost(){
 const router=useRouter(),insets=useSafeAreaInsets(),session=useLovableSession();
 const [category,setCategory]=useState<"literature"|"mathematics"|"gaming">("literature");
 const [title,setTitle]=useState(""),[body,setBody]=useState(""),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function submit(){setBusy(true);setError(null);try{const result=await createPost({category,title,body,agreed});router.replace({pathname:"/post/[id]",params:{id:result.id}});}catch{setError("Your post could not be saved. Check the title, text and your connection, then try again.");}finally{setBusy(false);}}
 return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":"height"}>
  <Stack.Screen options={{title:"Post for critique",headerShown:true}}/>
  <ScrollView className="flex-1 bg-background" keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{...readable,padding:16,paddingBottom:insets.bottom+32}}>
   {session.status!=="signedIn"?<AccountControls/>:<View className="gap-4">
    <Text className="text-sm text-muted-foreground">Your work is shown as Anonymous.</Text>
    <SegmentedControl value={category} onChange={setCategory} options={[{value:"literature",label:"Literature"},{value:"mathematics",label:"Maths"},{value:"gaming",label:"Gaming"}]}/>
    <View className="gap-2"><Text className="text-sm font-bold">Title</Text><Input accessibilityLabel="Title" value={title} onChangeText={setTitle} placeholder="What should people tear into?" maxLength={200}/></View>
    <View className="gap-2"><Text className="text-sm font-bold">Your text</Text><Input accessibilityLabel="Your text" value={body} onChangeText={setBody} placeholder="Paste your essay or proof" multiline textAlignVertical="top" className="min-h-[260px]" maxLength={60000}/><Text className="text-xs text-muted-foreground">Wrap maths in $ signs, like $x^2$. PDF uploads are available on the website.</Text></View>
    <Toggle label="I agree: yell at the work, not the person" value={agreed} onChange={setAgreed}/>
    {error&&<Text className="text-sm text-destructive">{error}</Text>}
    <SquawkButton label={busy?"Posting…":"Post for critique"} disabled={!agreed||title.trim().length<3||body.trim().length<20||busy} onPress={()=>void submit()}/>
   </View>}
  </ScrollView>
 </KeyboardAvoidingView>;
}
