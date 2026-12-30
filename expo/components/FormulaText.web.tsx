import { useMemo } from "react";
import { View } from "react-native";
import { mathPage } from "@/lib/math-page";
import { useThemeColors } from "@/lib/theme";
export function FormulaText({text}:{text:string}) {
 const c=useThemeColors();const html=useMemo(()=>mathPage(text,c.foreground,c.card),[text,c.foreground,c.card]);
 const height=Math.max(52,Math.ceil(text.length/40)*24+(text.includes("$$")?50:0));
 return <View pointerEvents="none" style={{height}}><iframe title="Formula passage" srcDoc={html} sandbox="" style={{border:0,width:"100%",height,pointerEvents:"none"}}/></View>;
}
