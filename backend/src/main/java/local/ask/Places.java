package local.ask;

import java.util.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

record Place(String slug, String name, String city) {}

final class Places {
    static final String DEFAULT="kopar-khairane";
    private static final Map<String,Place> catalog = new LinkedHashMap<>();
    static {
        city("Bengaluru","Indiranagar","Koramangala","Jayanagar","MG Road","Malleshwaram","HSR Layout","Whitefield","Electronic City");
        city("Navi Mumbai","Vashi","Sanpada","Nerul","Kopar Khairane","Kharghar","Airoli","Belapur");
        city("Mumbai","Andheri","Bandra","Dadar","Powai","Borivali","Chembur");
        city("Thane","Naupada","Majiwada","Hiranandani Estate");
        city("Mumbai","Bhandup","Mahim","GTB Road","GTB Nagar","Sion","Dharavi","Matunga","Matunga Road",
            "Wadala","Kings Circle","Chunabhatti","Kurla","Tilak Nagar","Govandi","Mankhurd","Trombay",
            "Anushakti Nagar","Deonar","Ghatkopar","Vikhroli","Kanjurmarg","Nahur","Mulund","Chandivali",
            "Sakinaka","Marol","SEEPZ","Hiranandani Gardens","Vidyavihar","Lokmanya Tilak Terminus",
            "Bandra Kurla Complex","Khar","Khar Road","Santacruz","Kalina","Vile Parle","Juhu","Versova",
            "Lokhandwala","Oshiwara","Jogeshwari","Ram Mandir","Goregaon","Aarey","Malad","Malwani",
            "Madh","Kandivali","Charkop","Dahisar","IC Colony","Gorai","Malabar Hill","Walkeshwar",
            "Colaba","Cuffe Parade","Churchgate","Nariman Point","Marine Lines","Marine Drive","Fort",
            "Kala Ghoda","CSMT","Masjid Bunder","Sandhurst Road","Charni Road","Girgaon","Grant Road",
            "Mumbai Central","Byculla","Mahalaxmi","Tardeo","Worli","Lower Parel","Parel","Elphinstone Road",
            "Prabhadevi","Sewri","Cotton Green","Reay Road","Dockyard Road","Chinchpokli","Currey Road",
            "Lalbaug","Shivaji Park","Dadar East","Dadar West","Bandra East","Bandra West","Andheri East",
            "Andheri West","Borivali East","Borivali West","Madanpura","Mazgaon","Malad East","Malad West");
        city("Navi Mumbai","Baman Dongri","Kharkopar","Ulwe","Seawoods","Darave","Juinagar","Turbhe",
            "Ghansoli","Rabale","Digha","Kopar Gaon","Mahape","Pawne","Nerul East","Nerul West",
            "Shiravane","Karave","NRI Complex","Kharghar Sector 35","Taloja","Khandeshwar","Kamothe",
            "Kalamboli","Gavhan","Ranjanpada","Nhava Sheva","Dronagiri","Uran");
        city("Thane","Thane West","Thane East","Kopri","Teen Hath Naka","Wagle Estate","Vartak Nagar",
            "Pokhran Road","Upvan","Manpada","Kolshet","Balkum","Kasarvadavali","Owale","Ghodbunder Road",
            "Brahmand","Patlipada","Kavesar","Kalwa","Mumbra","Diva","Shilphata","Kausa");
        city("Kalyan-Dombivli","Kalyan","Dombivli","Kalyan East","Kalyan West","Dombivli East","Dombivli West",
            "Thakurli","Kopar","Dombivli MIDC","Palava City","Khadakpada","Shahad","Titwala","Ambivli");
        city("Mira-Bhayandar","Mira Road","Bhayandar","Mira Road East","Mira Road West","Bhayandar East",
            "Bhayandar West","Kashimira","Uttan");
        city("Vasai-Virar","Vasai","Virar","Naigaon","Nalasopara","Vasai Road","Vasai East","Vasai West",
            "Virar East","Virar West","Nalasopara East","Nalasopara West","Arnala");
        city("Panvel","Panvel","Old Panvel","New Panvel","Karanjade","Khanda Colony","Palaspe","Rasayani");
        city("Bhiwandi","Bhiwandi","Anjurphata","Kalyan Road","Mankoli");
        city("Ulhasnagar","Ulhasnagar","Vitthalwadi","Shahad East");
        city("Ambernath-Badlapur","Ambernath","Badlapur","Belavali","Chikhloli");
        city("Palghar","Palghar","Vaitarna","Saphale","Kelve Road","Boisar","Dahanu Road");
        city("Raigad","Karjat","Neral","Khopoli","Pen","Alibag","Chowk","Khalapur","Matheran");
        city("Pune","Baner","Kothrud","Hinjawadi","Hadapsar","Viman Nagar");
        city("Delhi","Dwarka","Rohini","Saket","Lajpat Nagar","Karol Bagh");
        city("Gurugram","DLF Phase 1","Sohna Road","Sector 56");
        city("Noida","Sector 18","Sector 62","Sector 137");
        city("Hyderabad","Gachibowli","Madhapur","Banjara Hills","Kukatpally");
        city("Chennai","Adyar","Anna Nagar","Velachery","T Nagar");
        city("Kolkata","Salt Lake","New Town","Park Street","Ballygunge");
        city("Ahmedabad","Navrangpura","Satellite","Bopal");
        city("Jaipur","Malviya Nagar","Mansarovar","Vaishali Nagar");
        city("Kochi","Kakkanad","Edappally","Fort Kochi");
        city("Nagpur","Dharampeth","Sitabuldi","Manish Nagar");
    }
    private static void city(String city,String... names){
        for(String name:names){
            String key=name.toLowerCase(Locale.ROOT).replace(' ','-');
            if(catalog.putIfAbsent(key,new Place(key,name,city))!=null)
                throw new IllegalStateException("Duplicate locality ID "+key);
        }
    }
    static Collection<Place> all(){return catalog.values();}
    static Place require(String slug){
        Place place=catalog.get(slug);
        if(place==null) throw new ResponseStatusException(BAD_REQUEST,"Choose a listed neighbourhood.");
        return place;
    }
}
