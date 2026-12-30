import { View } from "react-native";
import { Text } from "@/components/ui/Text";
import { useThemeColors } from "@/lib/theme";
export function LiveReaders({count}:{count:number}) {
 const c=useThemeColors(); if(count<1) return null;
 return <View className="flex-row items-center gap-1"><View className="size-2 rounded-full" style={{backgroundColor:c.live}}/><Text className="text-[11px] text-muted-foreground">{count} reading now</Text></View>;
}
export function SquawkCount({count}:{count:number}) {
 return <View className="rounded-control border border-border px-2 py-1"><Text className="text-[11px] font-bold">{count} {count===1?"squawk":"squawks"}</Text></View>;
}
