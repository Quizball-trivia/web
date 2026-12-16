import { useLocalCosmetic } from "../store/useLocalCosmetic";
import { STADIUMS } from "./catalog";

const grounds = STADIUMS.map(s => s.id);

export function useStadiumPreview(disabled: boolean) {
  const local = useLocalCosmetic("stadium", disabled);
  if (!local) return null;
  return {
    owned: grounds,
    equipped: local.selected === "none" ? null : grounds.find(id => id === local.selected) ?? "tbilisi",
    choose: local.choose,
  };
}
