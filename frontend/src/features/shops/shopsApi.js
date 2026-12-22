import { api } from '@/app/api.js';

export const shopsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Public shop: displayName, bio, city, instagram, custom ({ accepting, startingPrice,
     * note }) and designs (cards with price and deliveryDays, in the crocheter's order).
     */
    getShop: build.query({
      query: (handle) => `/shops/${encodeURIComponent(handle)}`,
      providesTags: (result) => (result ? [{ type: 'Shop', id: result.handle }] : []),
    }),
    /** GET /shops/me: the crocheter's own shop with private fields, or null before setup. */
    getMyShop: build.query({
      query: () => '/shops/me',
      providesTags: [{ type: 'Shop', id: 'ME' }],
    }),
  }),
});

export const { useGetShopQuery, useGetMyShopQuery } = shopsApi;
