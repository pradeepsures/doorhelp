import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const getPageFromParams = (params) => {
  const requestedPage = Number(params.get("page"));
  return Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
};

export default function useListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageFromUrl = getPageFromParams(searchParams);
  const [page, setPageState] = useState(pageFromUrl);

  useEffect(() => {
    setPageState(pageFromUrl);
  }, [pageFromUrl]);

  const setPage = useCallback(
    (nextPageOrUpdater) => {
      const requestedPage =
        typeof nextPageOrUpdater === "function"
          ? nextPageOrUpdater(page)
          : nextPageOrUpdater;
      const nextPage = Number.isInteger(requestedPage) ? Math.max(1, requestedPage) : 1;

      setPageState(nextPage);
      setSearchParams(
        (currentParams) => {
          const updatedParams = new URLSearchParams(currentParams);
          if (nextPage === 1) {
            updatedParams.delete("page");
          } else {
            updatedParams.set("page", String(nextPage));
          }
          return updatedParams;
        },
        { replace: true }
      );
    },
    [page, setSearchParams]
  );

  return [page, setPage];
}
