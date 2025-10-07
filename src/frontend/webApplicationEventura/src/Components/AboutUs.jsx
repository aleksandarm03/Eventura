import { useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"

import vasiljevicA from "../assets/vasiljevicA.png"
import vukajlovicA from "../assets/vukajlovicA.png"
import mladenovicA from "../assets/mladenovicA.png"
import simicM from "../assets/simicM.png"
import dumanovicV from "../assets/dumanovicV.png"
import djordjeV from "../assets/djordje.png"

import logoEventura from "../assets/logo_eventura_crop.png"

import "./styles/AboutUs.css"

export default function AboutUs() {
    const navigate = useNavigate()
    const { t } = useTranslation()

    // Scroll na vrh stranice kada se komponenta mountuje
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    const teamMembers = [
        { name: "Đorđe Veljović", img: djordjeV, link: "https://www.linkedin.com/in/djordje-veljovic-b76681372/" },
        { name: "Aleksandar Vasiljević", img: vasiljevicA, link: "https://www.linkedin.com/in/aleksandar-vasilljevic-ba390037b/" },
        { name: "Ana Vukajlović", img: vukajlovicA, link: "https://rs.linkedin.com/in/ana-vukajlovi%C4%87-b84b02371" },
        { name: "Aleksandar Mladenović", img: mladenovicA, link: "https://www.linkedin.com/in/aleksandarm03?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app" },
        { name: "Martin Simić", img: simicM, link: "https://www.linkedin.com/in/martin-simic-a170b31ab?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=ios_app" },
        { name: "Vladimir Dumanović", img: dumanovicV, link: "https://www.linkedin.com/in/vladimir-dumanovi%C4%87-6b6ab8277/" },
    ]

    const sectionRefs = useRef([])

    useEffect(() => {
        const observer = new window.IntersectionObserver(
            (entries) => {
                entries.forEach((entry, index) => {
                    if(entry.isIntersecting) {
                        requestAnimationFrame(() => {
                            entry.target.classList.add("visible")
                            entry.target.classList.remove("hidden")
                        })
                    } else {
                        entry.target.classList.add("hidden")
                        entry.target.classList.remove("visible")
                    }
                })
            },
            {   threshold: 0.05,
                rootMargin: "0px 0px -150px 0px"
            }
        )
        sectionRefs.current.forEach((ref) => {
            if (ref) observer.observe(ref)
        })

        return () => observer.disconnect()
    }, [])

    const addToRefs = (el, index) => {
        if(el && !sectionRefs.current.includes(el)) {
            sectionRefs.current[index] = el
        }
    }

    return (
        <div className="about-us-container">
            <section className="hero-section" ref={(el) => addToRefs(el, 0)}>
                <div className="hero-content hero-flex">
                    <div className="hero-img-wrapper">
                        <img src={logoEventura} alt="Event illustration" />
                    </div>
                    <div>
                        <h1>{t("about.title")}</h1>
                        <p>{t("about.subtitle")}</p>
                    </div>
                </div>
            </section>

            <section className="section" ref={(el) => addToRefs(el, 1)}>
                <h2>{t("about.what_is.title")}</h2>
                <p>{t("about.what_is.desc")}</p>
            </section>

            <section className="section" ref={(el) => addToRefs(el, 2)}>
                <h2>{t("about.roles.title")}</h2>
                <div className="roles-container">
                    <div className="role-card">
                        <h3>{t("about.roles.organizers.title")}</h3>
                        <ul>
                            {t("about.roles.organizers.items", { returnObjects: true }).map((item, idx) => (
                                <li key={idx}>{item}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="role-card">
                        <h3>{t("about.roles.suppliers.title")}</h3>
                        <ul>
                            {t("about.roles.suppliers.items", { returnObjects: true }).map((item, idx) => (
                                <li key={idx}>{item}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="role-card">
                        <h3>{t("about.roles.attendees.title")}</h3>
                        <ul>
                            {t("about.roles.attendees.items", { returnObjects: true }).map((item, idx) => (
                                <li key={idx}>{item}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="section" ref={(el) => addToRefs(el, 3)}>
                <h2>{t("about.features.title")}</h2>
                <div className="features-container">
                    <div className="feature-column">
                        <h3>{t("about.features.web.title")}</h3>
                        <ul>
                            {t("about.features.web.items", { returnObjects: true }).map((item, idx) => (
                                <li key={`web-${idx}`}>{item}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="feature-column">
                        <h3>{t("about.features.mobile.title")}</h3>
                        <ul>
                            {t("about.features.mobile.items", { returnObjects: true }).map((item, idx) => (
                                <li key={`web-${idx}`}>{item}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="section-image-right" ref={(el) => addToRefs(el, 4)}>
                <div className="text">
                    <h2>{t("about.how_it_works.title")}</h2>
                    <p>{t("about.how_it_works.desc")}</p>
                </div>
                <img src="https://images.unsplash.com/photo-1542751110-97427bbecf20?auto=format&fit=crop&w=1200&q=80" alt="Working process" />
            </section>

            <section className="section" ref={(el) => addToRefs(el, 5)}>
               <h2>{t("about.mission.title")}</h2>
                <p>{t("about.mission.desc")}</p> 
            </section>

            <section className="section-image-left" ref={(el) => addToRefs(el, 6)}>
                <img src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80" alt="Vision" />
                <div className="text">
                    <h2>{t("about.vision.title")}</h2>
                    <p>{t("about.vision.desc")}</p>
                </div>
            </section>

            <section className="section" ref={(el) => addToRefs(el, 7)}>
                <h2>{t("about.team.title")}</h2>
                <p>{t("about.team.desc")}</p>

                <div className="team-gallery">
                    {teamMembers.map((member, idx) => (
                        member.link ? (
                            <a className="team-member" key={idx} href={member.link} target="_blank" rel="noopener noreferrer">
                                <img src={member.img} alt={member.name} />
                                <div className="member-overlay">
                                    <span className="member-name">{member.name}</span>
                                    <span className="member-role">{member.role}</span>
                                </div>
                            </a>
                        ) : (
                            <div className="team-member" key={idx}>
                                <img src={member.img} alt={member.name} />
                                <div className="member-overlay">
                                    <span className="member-name">{member.name}</span>
                                    <span className="member-role">{member.role}</span>
                                </div>
                            </div>
                        )
                    ))}
                </div>
            </section>

            <section className="section cta-section" ref={(el) => addToRefs(el, 8)}>
                <h2>{t("about.cta.title")}</h2>
                <div className="cta-buttons">
                    <button 
                        className="cta-button" 
                        onClick={() => navigate("/login", {state: {tab: "Registracija", userType: "Organizator"}})}
                    >
                        {t("about.cta.organizer_btn")}
                    </button>
                    <button 
                        className="cta-button"
                        onClick={() => navigate("/login", {state: {tab: "Registracija", userType: "Dobavljac"}})}
                    >
                        {t("about.cta.supplier_btn")}
                    </button>
                </div>
            </section>
        </div>
    )
}