import { api } from '@/app/api.js';

export const shopsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Public shop: displayName, bio, city, instagram, custom ({ accepting, startingPrice,
     * note }) and designs (cards with price and deliveryDays, in the crocheter's order).
     */
    getShop: build.query({
      query: (handle) => `/shops/${encodeURIComponent(handle)}`,
      providesTags: (result) =>
        result
          ? [
              { type: 'Shop', id: result.handle },
              { type: 'Shop', id: 'PUBLIC' },
            ]
          : [],
    }),
    /** GET /shops/me: the crocheter's own shop with private fields, or null before setup. */
    getMyShop: build.query({
      query: () => '/shops/me',
      providesTags: [{ type: 'Shop', id: 'ME' }],
    }),
    /** PATCH /shops/me: the first save creates the shop (needs a handle). Returns the own shop. */
    updateMyShop: build.mutation({
      query: (body) => ({ url: '/shops/me', method: 'PATCH', body }),
      async onQueryStarted(_body, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(shopsApi.util.upsertQueryData('getMyShop', undefined, data));
        } catch {
          // The form shows the error.
        }
      },
      invalidatesTags: (result) => (result ? [{ type: 'Shop', id: result.handle }] : []),
    }),
    /** PUT /shops/me/offerings: replaces the whole list. Returns the offerings with their cards. */
    setMyOfferings: build.mutation({
      query: (offerings) => ({ url: '/shops/me/offerings', method: 'PUT', body: { offerings } }),
      async onQueryStarted(_body, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            shopsApi.util.updateQueryData('getMyShop', undefined, (shop) => {
              if (shop) shop.offerings = data;
            }),
          );
        } catch {
          // The form shows the error.
        }
      },
      invalidatesTags: (result, error) => (error ? [] : [{ type: 'Shop', id: 'PUBLIC' }]),
    }),
  }),
});

export const {
  useGetShopQuery,
  useGetMyShopQuery,
  useUpdateMyShopMutation,
  useSetMyOfferingsMutation,
} = shopsApi;
