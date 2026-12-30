import { useGSAP } from "@gsap/react"
import gsap from "gsap"

// Single registration point: always import gsap and useGSAP from here.
gsap.registerPlugin(useGSAP)

export { gsap, useGSAP }
