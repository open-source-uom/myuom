import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useUomData } from "./useUomData";

// restaurant.json is scraped from the weekly menu PDF Student Care posts on
// uom.gr, opening hours included
export const useRestaurant = () => useUomData("restaurant").data;

const localDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// By date, or by weekday when the new week's PDF isn't up yet
export const menuOfDay = (restaurant, date) =>
  restaurant.days.find((day) => day.date === localDate(date)) ??
  restaurant.days.find((day) => day.weekday === date.getDay());

// Dishes are in Greek, restaurant.json has them in English too (translated
// when scraping), anything without a translation stays in Greek
export const useDishName = () => {
  const { i18n } = useTranslation();
  const restaurant = useRestaurant();
  const english = i18n.language?.startsWith("en");
  return (dish) => (english && restaurant?.en?.[dish]) || dish;
};

export const toFoodMenu = (meal, name = (dish) => dish) => ({
  mainDish: (meal?.main ?? []).map(name),
  salad: (meal?.salad ?? []).map(name),
  dessert: (meal?.dessert ?? []).map(name),
});

const minutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const useNow = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 45 * 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

// null until the menu is in
export const useTodaysMenu = () => {
  const now = useNow();
  const name = useDishName();
  const restaurant = useRestaurant();
  if (!restaurant) return null;

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isTomorrow = nowMinutes > minutes(restaurant.hours.dinner.end);
  const isLunch = isTomorrow || nowMinutes <= minutes(restaurant.hours.lunch.end);

  const day = menuOfDay(restaurant, isTomorrow ? tomorrow : now);
  return {
    isLunch,
    isTomorrow,
    fullMenu: {
      gevma: { foodMenu: toFoodMenu(day?.lunch, name) },
      deipno: { foodMenu: toFoodMenu(day?.dinner, name) },
    },
  };
};
