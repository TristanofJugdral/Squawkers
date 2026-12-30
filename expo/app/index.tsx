import { useCallback, useEffect, useState } from "react";
import { FlatList, Platform, View } from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HeaderActions, SegmentedControl } from "@/components/native";
import { LiveReaders, SquawkCount } from "@/components/StatusBadges";
import { SquawkButton } from "@/components/SquawkButton";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { listPosts, type ListPostsOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { age, categoryOptions, labels } from "@/lib/squawkers";

export default function Feed() {
 const router=useRouter(), insets=useSafeAreaInsets();
 const [category,setCategory]=useState<"all"|"literature"|"mathematics"|"gaming">("all");
 const [posts,setPosts]=useState<ListPostsOutput["posts"]>([]);
 const [loading,setLoading]=useState(true), [error,setError]=useState(false);
 const load=useCallback(async()=>{
  setError(false);
  try {const result=await listPosts(category==="all"?{}:{category});setPosts(result.posts);} catch {setError(true);} finally{setLoading(false);}
 },[category]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 useEffect(()=>{const timer=setInterval(()=>void load(),15_000);return()=>clearInterval(timer);},[load]);
 return <View className="flex-1 bg-background">
  <Stack.Screen options={{title:"The feed",headerShown:true,headerLargeTitleEnabled:true}}/>
  <HeaderActions actions={[{icon:"person.circle",label:"My work",onPress:()=>router.push("/me")}]} />
  <FlatList data={posts} keyExtractor={item=>item.id} refreshing={loading} onRefresh={()=>{setLoading(true);void load();}}
   contentInsetAdjustmentBehavior="automatic"
   contentContainerStyle={{...readable,paddingHorizontal:16,paddingTop:Platform.OS==="android"?insets.top:12,paddingBottom:16}}
   ListHeaderComponent={<View className="mb-4 gap-3"><Text className="text-xs text-muted-foreground">Anonymous. Human. Unfiltered ideas, not insults.</Text><SegmentedControl options={[...categoryOptions]} value={category} onChange={setCategory}/>{error&&<View className="gap-2"><Text>The feed could not load.</Text><Button variant="tinted" onPress={()=>void load()}>Retry</Button></View>}</View>}
   ListEmptyComponent={loading?<View className="gap-3">{[1,2,3].map(n=><View key={n} className="h-32 rounded-card bg-muted"/>)}</View>:!error?<Text>Nothing here yet. Post something for critique.</Text>:undefined}
   ItemSeparatorComponent={<View className="h-3"/>}
   renderItem={({item})=><ZoomLink href={{pathname:"/post/[id]",params:{id:item.id}}} accessibilityLabel={item.title}>
    <View className="rounded-card border border-border bg-card p-4">
     <View className="flex-row items-center justify-between gap-2"><Text className="flex-1 text-[11px] font-bold uppercase tracking-widest">{labels[item.category]??"Other"}{item.source==="reddit"?" · From Reddit":""}</Text><LiveReaders count={item.readers}/></View>
     <Text className="mt-2 text-[17px] font-bold leading-6">{item.title}</Text>
     <Text className="mt-1 text-[13px] leading-5 text-muted-foreground" numberOfLines={2}>{item.preview}</Text>
     <View className="mt-3 flex-row items-end justify-between gap-2"><Text className="flex-1 text-[11px] text-muted-foreground">{item.authorLabel} · {age(item.createdAt)}</Text><SquawkCount count={item.squawkCount}/></View>
    </View>
   </ZoomLink>}/>
  <View className="border-t border-border bg-background px-4 pt-3" style={{paddingBottom:Math.max(insets.bottom,12)}}><SquawkButton label="+ Post for Critique" onPress={()=>router.push("/new")}/></View>
 </View>;
}
