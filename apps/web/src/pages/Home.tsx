import Header from "@/components/Home/Header";
import Hero from "@/components/Home/Hero";
import Philosophy from "@/components/Home/Philosophy";
// Zastąpione przez blok 01 · Philosophy (Head Mental Care)
// import Diagnosis from "@/components/Home/Diagnosis";
import Ritual from "@/components/Home/Ritual";
import Ingredients from "@/components/Home/Ingredients";
import Studio from "@/components/Home/Studio";
import Training from "@/components/Home/Training";
import HeadSpa from "@/components/Home/HeadSpa";
// Tymczasowo ukryte — do przywrócenia w przyszłości
// import Tools from "@/components/Home/Tools";
import Consultation from "@/components/Home/Consultation";
import Footer from "@/components/Home/Footer";

const Home = () => (
  <>
    <Header />
    <Hero />
    <Philosophy />
    {/* <Diagnosis /> */}
    <Ritual />
    <Ingredients />
    <Studio />
    <Training />
    <HeadSpa />
    {/* Tymczasowo ukryty blok Tools (06) — plik src/components/Home/Tools.tsx pozostaje gotowy do przywrócenia */}
    {/* <Tools /> */}
    <Consultation />
    <Footer />
  </>
);

export default Home;