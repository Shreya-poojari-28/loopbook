import { api } from '@/app/api.js';
import { favouriteChanged } from '@/features/auth/authSlice.js';

const LIST = { type: 'Favourite', id: 'LIST' };

/** Takes a removed design out of every cached page of the list; returns the undo functions. */
function removeFromLists(designId, { dispatch, getState }) {
  return api.util
    .selectInvalidatedBy(getState(), [LIST])
    .filter(({ endpointName }) => endpointName === 'listFavourites')
    .map(({ originalArgs }) =>
      dispatch(
        favouritesApi.util.updateQueryData('listFavourites', originalArgs, (draft) => {
          const at = draft.items.findIndex((d) => d.id === designId);
          if (at < 0) return;
          draft.items.splice(at, 1);
          if (draft.page) draft.page.total -= 1;
        }),
      ),
    );
}

export const favouritesApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Saved designs as gallery cards: `{ items, page: { page, limit, total, pages } }`. */
    listFavourites: build.query({
      query: ({ page, limit }) => ({ url: '/users/me/favourites', params: { page, limit } }),
      transformResponse: (items, meta) => ({ items, page: meta?.page ?? null }),
      providesTags: (result) => [
        LIST,
        ...(result?.items ?? []).map((d) => ({ type: 'Design', id: d.id })),
      ],
    }),
    /**
     * Saves (`saved: true`) or removes a design. Hearts and the saved list change at once
     * and go back if the request fails.
     */
    setFavourite: build.mutation({
      query: ({ designId, saved }) => ({
        url: `/users/me/favourites/${encodeURIComponent(designId)}`,
        method: saved ? 'POST' : 'DELETE',
      }),
      async onQueryStarted({ designId, saved }, { dispatch, getState, queryFulfilled }) {
        dispatch(favouriteChanged({ designId, saved }));
        const patches = saved ? [] : removeFromLists(designId, { dispatch, getState });
        try {
          await queryFulfilled;
          // Again: a token refresh on the way replaces the user with the one from before.
          dispatch(favouriteChanged({ designId, saved }));
        } catch {
          dispatch(favouriteChanged({ designId, saved: !saved }));
          patches.forEach((patch) => patch.undo());
        }
      },
      invalidatesTags: (_result, error) => (error ? [] : [LIST]),
    }),
  }),
});

export const { useListFavouritesQuery, useSetFavouriteMutation } = favouritesApi;
