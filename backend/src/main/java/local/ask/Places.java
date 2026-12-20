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
