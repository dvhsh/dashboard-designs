/**
 * @file loading.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Root loading state for every route without its own.
 * @whererun [SERVER]
 */

import { RouteSkeleton } from "@/components/shared/route-skeleton";

/** Root loading boundary. */
const Loading = () => <RouteSkeleton />;

export default Loading;
