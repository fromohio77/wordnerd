import { useState } from "react";
import { Pressable, View } from "react-native";
import { useColors } from "@/lib/theme";
import { Icon } from "./Icon";
import { T } from "./ui";

/** Small select menu (works the same on iOS and web). */
export function Dropdown<K extends string>({ value, options, onChange, label }: {
  value: K; options: readonly (readonly [K, string])[]; onChange: (k: K) => void; label: string;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const cur = options.find(([k]) => k === value)?.[1] ?? "";
  return (
    <View style={{ zIndex: 10 }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={`${label}: ${cur}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 14,
          borderWidth: 1.5, borderColor: c.line, backgroundColor: c.shell }}>
        <T size={13} color={c.mute}>{label}</T>
        <T w="semibold" size={15}>{cur}</T>
        <Icon name="down" size={16} color={c.mute} />
      </Pressable>
      {open && (
        <View style={{ position: "absolute", top: 50, right: 0, minWidth: 150, backgroundColor: c.shell, borderRadius: 14,
          borderWidth: 1.5, borderColor: c.line, padding: 6, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 }}>
          {options.map(([k, l]) => (
            <Pressable key={k} onPress={() => { onChange(k); setOpen(false); }} accessibilityRole="menuitem"
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10,
                backgroundColor: k === value ? c.lav : hovered || pressed ? c.soft : "transparent" })}>
              <T w={k === value ? "semibold" : "regular"} color={k === value ? c.violet : c.ink}>{l}</T>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
