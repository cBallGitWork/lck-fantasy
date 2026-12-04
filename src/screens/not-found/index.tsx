import { tabTitle } from "../../paths";
import { NotFoundPage } from "./NotFoundPage";
import { WORDS } from "./words";

/** The tab's title on a wrong address: `No such page · Flol`. */
export const NOT_FOUND_TITLE = tabTitle(WORDS.title);

/** The route for any address no other route takes. */
export const NotFoundScreen = () => <NotFoundPage />;
