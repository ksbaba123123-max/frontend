import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

/**
 * Horizontal Swiper row (mirrors reddybook.info .mySwiper / top-baner).
 */
export default function SlideRow({
  className = "",
  children,
  slidesPerView = 3,
  spaceBetween = 2,
  loop = true,
  autoplay = false,
  navigation = true,
  speed = 500,
}) {
  const [navEls, setNavEls] = useState({ prev: null, next: null });
  const slides = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];

  return (
    <div className={`slide-row ${className}`.trim()}>
      {navigation ? (
        <>
          <button
            type="button"
            className="slide-nav prev"
            aria-label="Previous"
            ref={(node) => {
              if (node && navEls.prev !== node) setNavEls((cur) => ({ ...cur, prev: node }));
            }}
          />
          <button
            type="button"
            className="slide-nav next"
            aria-label="Next"
            ref={(node) => {
              if (node && navEls.next !== node) setNavEls((cur) => ({ ...cur, next: node }));
            }}
          />
        </>
      ) : null}
      <Swiper
        key={navigation ? `${!!navEls.prev}-${!!navEls.next}` : "no-nav"}
        modules={[Autoplay, Navigation]}
        className="home-swiper"
        slidesPerView={slidesPerView}
        spaceBetween={spaceBetween}
        breakpoints={{
          0: { slidesPerView: Math.min(1.35, slidesPerView) },
          520: { slidesPerView: Math.min(2, slidesPerView) },
          900: { slidesPerView },
        }}
        loop={loop && slides.length > 3}
        speed={speed}
        autoplay={
          autoplay
            ? { delay: 3200, disableOnInteraction: false, pauseOnMouseEnter: true }
            : false
        }
        navigation={
          navigation && navEls.prev && navEls.next
            ? { prevEl: navEls.prev, nextEl: navEls.next }
            : false
        }
        watchOverflow
      >
        {slides.map((child, index) => (
          <SwiperSlide key={child.key || index}>{child}</SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
