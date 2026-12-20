import { useDishName, useRestaurant } from "./useTodaysMenu";

// null until the menu is in
export const useWeeklyRestaurantMenu = () => {
  const restaurant = useRestaurant();
  const name = useDishName();
  if (!restaurant) return null;
  const meal = (m) => ({ main: m.main.map(name), salad: m.salad.map(name), dessert: m.dessert.map(name) });
  return {
    ...restaurant,
    days: restaurant.days.map((day) => ({ ...day, lunch: meal(day.lunch), dinner: meal(day.dinner) })),
  };
};
