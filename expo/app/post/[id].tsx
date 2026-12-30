import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FormulaText } from "@/components/FormulaText";
import { AccountControls } from "@/components/AccountControls";
import { SegmentedControl, Toggle } from "@/components/native";
import { LiveReaders, SquawkCount } from "@/components/StatusBadges";
import { SquawkButton } from "@/components/SquawkButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { blockAuthor, createSquawk, getPost, pingReaders, reportSquawk, type GetPostOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { findFlaggedWord, SQUAWK_WARNING } from "@/lib/moderation";
import { age, labels, sentences } from "@/lib/squawkers";
import { useThemeColors } from "@/lib/theme";

type DocumentRow = {kind:"line";line:{start:number;end:number;text:string}} | {kind:"squawk";squawk:GetPostOutput["squawks"][number]};
export default function Post(){
 const params=useLocalSearchParams<{id:string}>(),id=params.id;
 const session=useLovableSession(),insets=useSafeAreaInsets(),c=useThemeColors(),toast=useToast();
 const [post,setPost]=useState<GetPostOutput|null>(null),[error,setError]=useState(false),[tab,setTab]=useState<"document"|"squawks">("document");
 const [showMarks,setShowMarks]=useState(true),[selected,setSelected]=useState<{start:number;end:number;text:string}|null>(null),[replyId,setReplyId]=useState<string|null>(null);
 const [body,setBody]=useState(""),[busy,setBusy]=useState(false),[warning,setWarning]=useState<string|null>(null),[reporting,setReporting]=useState<string|null>(null);
 const [viewerId]=useState(()=>`phone_${Math.random().toString(36).slice(2)}${Date.now()}`);
 const load=useCallback(async()=>{try{setPost(await getPost({id}));setError(false);}catch{setError(true);}},[id]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 useEffect(()=>{const timer=setInterval(()=>void load(),10_000);return()=>clearInterval(timer);},[load]);
 useEffect(()=>{const beat=()=>{void pingReaders({id,viewerId}).then(r=>setPost(p=>p?{...p,readers:r.readers}:p)).catch(()=>undefined);};beat();const timer=setInterval(beat,15_000);return()=>clearInterval(timer);},[id,viewerId]);
 const lines=useMemo(()=>sentences(post?.body??""),[post?.body]);
 async function squawk(){if(findFlaggedWord(body)){setWarning(SQUAWK_WARNING);return;}setBusy(true);setWarning(null);try{await createSquawk({id,body,...(replyId?{parentId:replyId}:{}),...(selected&&!replyId?{start:selected.start,end:selected.end}:{})});setBody("");setSelected(null);setReplyId(null);await load();toast.show({message:"Your squawk is in."});}catch{setWarning("That squawk could not be sent. Try again.");}finally{setBusy(false);}}
 async function report(reason:"harassment"|"hate"|"off_topic"){if(!reporting)return;try{await reportSquawk({id:reporting,reason});setReporting(null);toast.show({message:"Report sent."});}catch{toast.show({message:"The report could not be sent. Sign in, then try again."});}}
 async function block(squawkId:string){try{await blockAuthor({id:squawkId});await load();toast.show({message:"You will no longer see this person's squawks."});}catch{toast.show({message:"Could not block this person. Sign in, then try again."});}}
 return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":"height"}>
  <Stack.Screen options={{title:"Critique",headerShown:true}}/>
  <FlatList<DocumentRow> className="flex-1 bg-background" data={tab==="document"?lines.map(line=>({kind:"line" as const,line})):post?.squawks.map(squawk=>({kind:"squawk" as const,squawk}))??[]} keyExtractor={item=>item.kind==="line"?String(item.line.start):item.squawk.id} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic"
   contentContainerStyle={{...readable,padding:16,paddingBottom:insets.bottom+32}}
   ListHeaderComponent={<View className="gap-3 mb-4">
    {error?<><Text>This post could not load.</Text><Button onPress={()=>void load()}>Retry</Button></>:!post?<View className="h-48 rounded-card bg-muted"/>:<>
     <View className="flex-row items-center justify-between gap-2"><Text className="flex-1 text-[11px] uppercase font-bold">{labels[post.category]??"Other"}</Text><LiveReaders count={post.readers}/></View>
     <Text className="text-[22px] font-bold leading-7">{post.title}</Text>
     <View className="flex-row justify-between items-center gap-2"><Text className="flex-1 text-xs text-muted-foreground">{post.authorLabel}</Text><SquawkCount count={post.squawks.length}/></View>
     <SegmentedControl value={tab} onChange={setTab} options={[{value:"document",label:"Document"},{value:"squawks",label:`Squawks (${post.squawks.length})`}]}/>
     {tab==="document"&&<><Toggle label="StudyJug Mode: Show Inline Marks" value={showMarks} onChange={setShowMarks}/><Text className="text-xs text-muted-foreground">Tap a sentence to squawk on it. Hold a highlighted sentence to open its feedback.</Text></>}
    </>}
   </View>}
   renderItem={({item:row})=>{if(row.kind==="squawk"){const s=row.squawk;return <View className="rounded-card border border-border bg-card p-3 gap-2" style={s.parentId?{marginLeft:16}:undefined}>
      <Text className="text-xs font-bold">{s.label}{s.mine?" (you)":""} · {age(s.createdAt)}</Text>
      {s.quote&&<Text className="text-xs p-2 rounded-control" style={{backgroundColor:c.mark}}>{s.quote}</Text>}
      <Text className="text-sm leading-5">{s.body}</Text>
      <View className="flex-row flex-wrap gap-2"><Button variant="ghost" onPress={()=>{setReplyId(s.parentId??s.id);setSelected(null);}}>Reply</Button>{!s.mine&&<><Button variant="ghost" onPress={()=>setReporting(s.id)}>Report</Button><Button variant="ghost" onPress={()=>void block(s.id)}>Block</Button></>}</View>
     </View>;}const item=row.line;const marks=(post?.squawks??[]).filter(s=>s.start!==null&&s.end!==null&&s.start<item.end&&s.end>item.start);const marked=showMarks&&marks.length>0;return <Pressable accessibilityRole="button" accessibilityLabel={`Critique: ${item.text}`} onPress={()=>{setSelected(item);setReplyId(null);setTab("squawks");}} onLongPress={()=>{if(marked){setTab("squawks");setSelected(null);}}} className="min-h-[44px] rounded-control px-2 py-1 active:opacity-70" style={marked?{backgroundColor:c.mark}:undefined}>{item.text.includes("$")?<FormulaText text={item.text}/>:<Text className="text-[15px] leading-6">{item.text}</Text>}</Pressable>;}}
   ListFooterComponent={post?<View className="gap-4">
    {tab==="document"?<Button variant="tinted" onPress={()=>{setSelected(null);setReplyId(null);setTab("squawks");}}>Squawk on the whole piece</Button>:<>
     {session.status!=="signedIn"?<AccountControls/>:<View className="gap-2 rounded-card border border-border bg-card p-3">
      {(selected||replyId)&&<Pressable accessibilityRole="button" onPress={()=>{setSelected(null);setReplyId(null);}} className="min-h-[44px] rounded-control p-2" style={{backgroundColor:c.mark}}><Text className="text-xs">{selected?.text??"Replying to a squawk"} · Clear</Text></Pressable>}
      <Input accessibilityLabel="Your squawk" placeholder={selected?"Squawk at this passage":"Squawk on the whole piece"} multiline className="min-h-[100px]" value={body} onChangeText={value=>{setBody(value);setWarning(null);}}/>
      {warning&&<Text className="text-sm font-bold" style={{color:c.squawkForeground,backgroundColor:c.squawk}}>{warning}</Text>}
      <SquawkButton label={busy?"Squawking…":replyId?"Reply":"Squawk"} disabled={busy||body.trim().length<2} onPress={()=>void squawk()}/>
     </View>}
     {reporting&&<View className="gap-2 rounded-card border border-border p-3"><Text className="font-bold">Report this squawk</Text>{([{reason:"harassment",label:"Personal harassment"},{reason:"hate",label:"Hate speech"},{reason:"off_topic",label:"Off-topic"}] as const).map(r=><Button key={r.reason} variant="tinted" onPress={()=>void report(r.reason)}>{r.label}</Button>)}<Button variant="ghost" onPress={()=>setReporting(null)}>Cancel</Button></View>}
     {post.squawks.length===0&&<Text className="text-sm text-muted-foreground">No squawks yet. Be #1.</Text>}
     {post.redditComments.length>0&&<View className="gap-2"><Text className="text-lg font-bold">From Reddit</Text><Text className="text-xs text-muted-foreground">Read-only. Not counted as squawks.</Text>{post.redditComments.map(r=><View key={r.id} className="bg-muted rounded-card p-3" style={{marginLeft:Math.min(r.depth,4)*8}}><Text className="text-xs text-muted-foreground">Reddit commenter · {r.score} points</Text><Text className="text-sm">{r.body}</Text></View>)}</View>}
    </>}
   </View>:undefined}/>
 </KeyboardAvoidingView>;
}
