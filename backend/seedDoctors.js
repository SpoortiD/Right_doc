require("dotenv").config();

const mongoose = require("mongoose");
const Doctor = require("./models/Doctor");

const doctors = [
    {
        name: "Dr. Rahul Sharma",
        email: "dr.rahul@rightdoc.com",
        phone: "9845012341",
        degree: "MBBS, MD (General Medicine)",
        specialization: "General Physician",
        experience: "10 Years",
        hospitalName: "Belagavi City Civil Hospital",
        hospitalLocation: "Club Road, Belagavi",
        hospitalPhone: "0831-2401121",
        rating: "4.8",
        location: "Club Road, Belagavi",
        about: "Experienced doctor providing general medical consultation, preventive care, and treatment for chronic and acute illnesses."
    },
    {
        name: "Dr. Priya Patil",
        email: "dr.priya@rightdoc.com",
        phone: "9845012342",
        degree: "MBBS, DNB (Family Medicine)",
        specialization: "General Physician",
        experience: "8 Years",
        hospitalName: "KLE Centenary Hospital",
        hospitalLocation: "Nehru Nagar, Belagavi",
        hospitalPhone: "0831-2401122",
        rating: "4.7",
        location: "Nehru Nagar, Belagavi",
        about: "Consultation specialist for common illnesses, fever, seasonal viral infections, migraines, and general health checkups."
    },
    {
        name: "Dr. Ananya Rao",
        email: "dr.ananya@rightdoc.com",
        phone: "9845012343",
        degree: "MBBS, MD, DM (Cardiology)",
        specialization: "Cardiologist",
        experience: "12 Years",
        hospitalName: "Apollo Heart Care Hospital",
        hospitalLocation: "Civil Hospital Road, Belagavi",
        hospitalPhone: "0831-2401123",
        rating: "4.9",
        location: "Civil Hospital Road, Belagavi",
        about: "Senior Cardiologist specializing in heart disease prevention, hypertension, arrhythmia, ECG analysis, and cardiovascular surgery recovery."
    },
    {
        name: "Dr. Sneha Kulkarni",
        email: "dr.sneha@rightdoc.com",
        phone: "9845012344",
        degree: "MBBS, MD (Dermatology)",
        specialization: "Dermatologist",
        experience: "9 Years",
        hospitalName: "Belgaum Skin & Laser Centre",
        hospitalLocation: "College Road, Belagavi",
        hospitalPhone: "0831-2401124",
        rating: "4.8",
        location: "College Road, Belagavi",
        about: "Specialist in dermatological treatments, acne management, psoriasis, eczema, hair loss, and cosmetic laser care."
    },
    {
        name: "Dr. Amit Joshi",
        email: "dr.amit@rightdoc.com",
        phone: "9845012345",
        degree: "MBBS, MS (Orthopedics)",
        specialization: "Orthopedic",
        experience: "11 Years",
        hospitalName: "Sanjeevani Bone & Joint Institute",
        hospitalLocation: "Tilakwadi, Belagavi",
        hospitalPhone: "0831-2401125",
        rating: "4.7",
        location: "Tilakwadi, Belagavi",
        about: "Specialist in bone fractures, joint pain, spine disorders, sports ligament tears, arthroscopy, and arthritis management."
    },
    {
        name: "Dr. Neha Desai",
        email: "dr.neha@rightdoc.com",
        phone: "9845012346",
        degree: "MBBS, MS (Ophthalmology)",
        specialization: "Ophthalmologist",
        experience: "7 Years",
        hospitalName: "Netradham Eye Hospital",
        hospitalLocation: "Khanapur Road, Belagavi",
        hospitalPhone: "0831-2401126",
        rating: "4.6",
        location: "Khanapur Road, Belagavi",
        about: "Ophthalmic surgeon specializing in cataract surgery, refractive vision correction, glaucoma, and pediatric eye health."
    },
    {
        name: "Dr. Kiran Rao",
        email: "dr.kiran@rightdoc.com",
        phone: "9845012347",
        degree: "MBBS, MD, DM (Endocrinology)",
        specialization: "Endocrinologist",
        experience: "10 Years",
        hospitalName: "EndoCare Diabetes & Thyroid Centre",
        hospitalLocation: "Camp Area, Belagavi",
        hospitalPhone: "0831-2401127",
        rating: "4.8",
        location: "Camp Area, Belagavi",
        about: "Specialist in Type 1 & 2 diabetes management, thyroid disorders, PCOS, metabolic syndromes, and hormone replacement therapies."
    },
    {
        name: "Dr. Meera Joshi",
        email: "dr.meera@rightdoc.com",
        phone: "9845012348",
        degree: "MBBS, MD, DM (Gastroenterology)",
        specialization: "Gastroenterologist",
        experience: "12 Years",
        hospitalName: "Gastro-Liver Care Super Speciality",
        hospitalLocation: "Shahapur, Belagavi",
        hospitalPhone: "0831-2401128",
        rating: "4.9",
        location: "Shahapur, Belagavi",
        about: "Expert in digestive tract disorders, acid reflux, peptic ulcers, liver disease, endoscopy, and inflammatory bowel diseases."
    },
    {
        name: "Dr. Arjun Patil",
        email: "dr.arjun@rightdoc.com",
        phone: "9845012349",
        degree: "MBBS, MD, DM (Neurology)",
        specialization: "Neurologist",
        experience: "13 Years",
        hospitalName: "Neuro Spine Multi-Speciality Clinic",
        hospitalLocation: "Rani Chennamma Circle, Belagavi",
        hospitalPhone: "0831-2401129",
        rating: "4.9",
        location: "Rani Chennamma Circle, Belagavi",
        about: "Specialist in migraine headaches, stroke rehabilitation, epilepsy, neuropathies, Parkinson's disease, and memory disorders."
    },
    {
        name: "Dr. Kavya Deshmukh",
        email: "dr.kavya@rightdoc.com",
        phone: "9845012350",
        degree: "MBBS, MD (Pediatrics)",
        specialization: "Pediatrician",
        experience: "9 Years",
        hospitalName: "Rainbow Children's Care Hospital",
        hospitalLocation: "Goa Ves, Belagavi",
        hospitalPhone: "0831-2401130",
        rating: "4.8",
        location: "Goa Ves, Belagavi",
        about: "Dedicated healthcare for infants, toddlers, and children including newborn checkups, immunizations, and pediatric viral treatment."
    },
    {
        name: "Dr. Rohan Kulkarni",
        email: "dr.rohan@rightdoc.com",
        phone: "9845012351",
        degree: "BDS, MDS (Oral & Maxillofacial Surgery)",
        specialization: "Dentist",
        experience: "8 Years",
        hospitalName: "Smile Dental Clinic & Implant Centre",
        hospitalLocation: "Bogarves, Belagavi",
        hospitalPhone: "0831-2401131",
        rating: "4.7",
        location: "Bogarves, Belagavi",
        about: "Dental surgeon offering root canal treatments, painless tooth extractions, dental implants, teeth cleaning, and cosmetic smile designs."
    },
    {
        name: "Dr. Pooja Naik",
        email: "dr.pooja@rightdoc.com",
        phone: "9845012352",
        degree: "MBBS, MS (ENT)",
        specialization: "ENT Specialist",
        experience: "10 Years",
        hospitalName: "Swara ENT & Hearing Centre",
        hospitalLocation: "Ramdev Galli, Belagavi",
        hospitalPhone: "0831-2401132",
        rating: "4.8",
        location: "Ramdev Galli, Belagavi",
        about: "Specialist in ear infections, sinusitis, tonsillitis, hearing disorders, vertigo, tinnitus, and throat endoscopic diagnosis."
    },
    {
        name: "Dr. Sunita Hegde",
        email: "dr.sunita@rightdoc.com",
        phone: "9845012353",
        degree: "MBBS, MS (OBG), DGO",
        specialization: "Gynecologist",
        experience: "11 Years",
        hospitalName: "Matru Sparsh Women & Child Hospital",
        hospitalLocation: "Subhash Nagar, Belagavi",
        hospitalPhone: "0831-2401133",
        rating: "4.9",
        location: "Subhash Nagar, Belagavi",
        about: "Senior consultant in obstetrics and gynecology, prenatal care, high-risk pregnancy, PCOS/PCOD, and women reproductive health."
    },
    {
        name: "Dr. Rajesh Kothari",
        email: "dr.rajesh@rightdoc.com",
        phone: "9845012354",
        degree: "MBBS, MD (Psychiatry)",
        specialization: "Psychiatrist",
        experience: "10 Years",
        hospitalName: "Manas Mind & Wellness Clinic",
        hospitalLocation: "Angol Main Road, Belagavi",
        hospitalPhone: "0831-2401134",
        rating: "4.8",
        location: "Angol Main Road, Belagavi",
        about: "Specialist in adult and adolescent psychiatry, anxiety disorders, clinical depression, insomnia, stress counseling, and cognitive behavioral therapy."
    }
];

async function seedDoctors() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        await Doctor.deleteMany({});

        // Set default password "doctor123" for each seed doctor so they can also log in directly
        for (const docData of doctors) {
            const doc = new Doctor(docData);
            doc.setPassword("doctor123");
            await doc.save();
        }

        console.log(`Successfully seeded ${doctors.length} doctors with degrees, hospital details, and login accounts!`);

        await mongoose.disconnect();
    } catch (error) {
        console.error("Error seeding doctors:", error);
        process.exit(1);
    }
}

seedDoctors();
