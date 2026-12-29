import en from "./en.json";
import ka from "./ka.json";
import es from "./es.json";
import tr from "./tr.json";
import ru from "./ru.json";
import pt from "./pt.json";
import de from "./de.json";
import fr from "./fr.json";
import el from "./el.json";
import it from "./it.json";
import id from "./id.json";
import ar from "./ar.json";
import short from "./short.json";

const FILES: readonly Readonly<Record<string, string>>[] = [en, ka, es, tr, ru, pt, de, fr, el, it, id, ar, short];

/** Every name of every club, for searching: import it lazily. Club id → names in NAME_ORDER, then the short names. */
const allClubNames: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  Object.keys(en).map((clubId) => [clubId, FILES.map((file) => file[clubId] ?? "")]),
);
export default allClubNames;
