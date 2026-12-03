package com.app.controller;

import com.app.auth.AppUser;
import com.app.auth.UserAccessService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/operations")
@CrossOrigin(origins={"http://localhost:5173","http://127.0.0.1:5173","http://localhost:4173"})
public class OperationsController {
    private final JdbcTemplate db;
    private final UserAccessService access;
    private record Resource(String table, LinkedHashMap<String,String> fields, Set<String> required) {}
    private final Map<String,Resource> resources = new HashMap<>();

    public OperationsController(JdbcTemplate db, UserAccessService access) {
        this.db=db; this.access=access;
        add("drivers","fleet_drivers", fields("name","name","licenseNumber","license_number","licenseExpiry","license_expiry","phone","phone","email","email","status","status"), "name","licenseNumber");
        add("assignments","vehicle_assignments", fields("vehicleId","vehicle_id","driverId","driver_id","assignedAt","assigned_at","returnedAt","returned_at","status","status","notes","notes"), "vehicleId","driverId","assignedAt");
        add("trips","fleet_trips", fields("vehicleId","vehicle_id","driverId","driver_id","origin","origin","destination","destination","startTime","start_time","endTime","end_time","startOdometer","start_odometer","endOdometer","end_odometer","status","status","purpose","purpose"), "vehicleId","driverId","origin","destination","startTime");
        add("inspections","vehicle_inspections", fields("vehicleId","vehicle_id","inspectionDate","inspection_date","brakes","brakes","tyres","tyres","lights","lights","engine","engine","battery","battery","notes","notes","result","result"), "vehicleId","inspectionDate","result");
        add("fuel","fuel_entries", fields("vehicleId","vehicle_id","entryDate","entry_date","litres","litres","pricePerLitre","price_per_litre","totalCost","total_cost","odometer","odometer","station","station"), "vehicleId","entryDate","litres","totalCost");
        add("expenses","fleet_expenses", fields("vehicleId","vehicle_id","category","category","amount","amount","expenseDate","expense_date","description","description","paymentMethod","payment_method"), "category","amount","expenseDate");
        add("invoices","fleet_invoices", fields("vehicleId","vehicle_id","invoiceNumber","invoice_number","vendor","vendor","issueDate","issue_date","dueDate","due_date","amount","amount","status","status","description","description"), "invoiceNumber","vendor","issueDate","amount");
    }
    private void add(String key,String table,LinkedHashMap<String,String> fields,String... required){resources.put(key,new Resource(table,fields,Set.of(required)));}
    private LinkedHashMap<String,String> fields(String... pairs){LinkedHashMap<String,String> m=new LinkedHashMap<>();for(int i=0;i<pairs.length;i+=2)m.put(pairs[i],pairs[i+1]);return m;}
    private AppUser user(String token){return access.require(token);}
    private boolean admin(AppUser u){return access.isAdmin(u);}
    private String ownerClause(AppUser u){return admin(u)?"":" WHERE owner_user_id = "+u.getId();}
    private Resource resource(String key){Resource r=resources.get(key);if(r==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Unknown operations module");return r;}

    @GetMapping("/{key}") public List<Map<String,Object>> list(@RequestHeader("X-Auth-Token") String token,@PathVariable String key){AppUser u=user(token);Resource r=resource(key);String sql="SELECT * FROM "+r.table()+ownerClause(u)+" ORDER BY id DESC";return db.queryForList(sql);}
    @PostMapping("/{key}") public Map<String,Object> create(@RequestHeader("X-Auth-Token") String token,@PathVariable String key,@RequestBody Map<String,Object> body){AppUser u=user(token);Resource r=resource(key);validate(r,body);validateReferences(u,key,body);LinkedHashMap<String,Object> values=values(r,body);values.put("owner_user_id",ownerFor(u,key,body));String cols=String.join(",",values.keySet());String marks=String.join(",",Collections.nCopies(values.size(),"?"));Object[] args=values.values().toArray();db.update("INSERT INTO "+r.table()+" ("+cols+") VALUES ("+marks+")",args);Long id=db.queryForObject("SELECT LAST_INSERT_ID()",Long.class);return one(u,r,id);}
    @PutMapping("/{key}/{id}") public Map<String,Object> update(@RequestHeader("X-Auth-Token") String token,@PathVariable String key,@PathVariable Long id,@RequestBody Map<String,Object> body){AppUser u=user(token);Resource r=resource(key);ensureOwned(u,r,id);validate(r,body);validateReferences(u,key,body);LinkedHashMap<String,Object> values=values(r,body);if(values.isEmpty())return one(u,r,id);String set=String.join(",",values.keySet().stream().map(k->k+"=?").toList());List<Object> args=new ArrayList<>(values.values());args.add(id);String sql="UPDATE "+r.table()+" SET "+set+" WHERE id=?"+(admin(u)?"":" AND owner_user_id=?");if(!admin(u))args.add(u.getId());db.update(sql,args.toArray());return one(u,r,id);}
    @DeleteMapping("/{key}/{id}") public Map<String,String> delete(@RequestHeader("X-Auth-Token") String token,@PathVariable String key,@PathVariable Long id){AppUser u=user(token);Resource r=resource(key);ensureOwned(u,r,id);String sql="DELETE FROM "+r.table()+" WHERE id=?"+(admin(u)?"":" AND owner_user_id=?");if(admin(u))db.update(sql,id);else db.update(sql,id,u.getId());return Map.of("message","Record deleted successfully");}
    @GetMapping("/analytics/summary") public Map<String,Object> analytics(@RequestHeader("X-Auth-Token") String token){AppUser u=user(token);String where=admin(u)?"":" WHERE owner_user_id="+u.getId();String join=admin(u)?"":" WHERE e.owner_user_id="+u.getId();Map<String,Object> m=new LinkedHashMap<>();m.put("drivers",count("fleet_drivers",where));m.put("trips",count("fleet_trips",where));m.put("inspections",count("vehicle_inspections",where));m.put("fuelLitres",scalar("SELECT COALESCE(SUM(litres),0) FROM fuel_entries"+where));m.put("fuelSpend",scalar("SELECT COALESCE(SUM(total_cost),0) FROM fuel_entries"+where));m.put("expenseSpend",scalar("SELECT COALESCE(SUM(amount),0) FROM fleet_expenses"+where));m.put("invoiceTotal",scalar("SELECT COALESCE(SUM(amount),0) FROM fleet_invoices"+where));m.put("totalOperatingCost",((Number)m.get("fuelSpend")).doubleValue()+((Number)m.get("expenseSpend")).doubleValue());return m;}
    private Long ownerFor(AppUser u,String key,Map<String,Object> body){
        if(!admin(u)) return u.getId();
        Object vehicle=body.get("vehicleId");
        if(vehicle!=null){List<Long> owners=db.query("SELECT owner_user_id FROM vehicle WHERE vehicle_id=?",(rs,row)->{long id=rs.getLong(1);return rs.wasNull()?null:id;},Long.parseLong(vehicle.toString()));if(!owners.isEmpty()&&owners.get(0)!=null)return owners.get(0);}
        Object driver=body.get("driverId");
        if(driver!=null){List<Long> owners=db.query("SELECT owner_user_id FROM fleet_drivers WHERE id=?",(rs,row)->rs.getLong(1),Long.parseLong(driver.toString()));if(!owners.isEmpty())return owners.get(0);}
        return u.getId();
    }
    private long count(String table,String where){Long n=db.queryForObject("SELECT COUNT(*) FROM "+table+where,Long.class);return n==null?0:n;}
    private Object scalar(String sql){return db.queryForObject(sql,Object.class);}
    private Map<String,Object> one(AppUser u,Resource r,Long id){String sql="SELECT * FROM "+r.table()+" WHERE id=?"+(admin(u)?"":" AND owner_user_id=?");List<Map<String,Object>> rows=admin(u)?db.queryForList(sql,id):db.queryForList(sql,id,u.getId());if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Record not found");return rows.get(0);}
    private void ensureOwned(AppUser u,Resource r,Long id){one(u,r,id);}
    private LinkedHashMap<String,Object> values(Resource r,Map<String,Object> body){LinkedHashMap<String,Object> v=new LinkedHashMap<>();for(var e:r.fields().entrySet()) if(body.containsKey(e.getKey())) {
            Object value=body.get(e.getKey());
            if(value instanceof String text && Set.of("assigned_at","returned_at","start_time","end_time").contains(e.getValue())) {
                value=text.replace('T',' '); if(((String)value).length()==16)value=value+":00";
            }
            v.put(e.getValue(),value);
        } return v;}
    private void validate(Resource r,Map<String,Object> b){for(String key:r.required())if(b.get(key)==null||b.get(key).toString().isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,key+" is required");}
    private void validateReferences(AppUser u,String key,Map<String,Object> b){for(String field:List.of("vehicleId","driverId")){Object raw=b.get(field);if(raw==null)continue;long id;try{id=Long.parseLong(raw.toString());}catch(Exception e){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid "+field);}
      if(field.equals("vehicleId")){String sql="SELECT COUNT(*) FROM vehicle WHERE vehicle_id=?"+(admin(u)?"":" AND owner_user_id=?");Long n=admin(u)?db.queryForObject(sql,Long.class,id):db.queryForObject(sql,Long.class,id,u.getId());if(n==null||n==0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Vehicle is not available to this account");}
      else {String sql="SELECT COUNT(*) FROM fleet_drivers WHERE id=?"+(admin(u)?"":" AND owner_user_id=?");Long n=admin(u)?db.queryForObject(sql,Long.class,id):db.queryForObject(sql,Long.class,id,u.getId());if(n==null||n==0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Driver is not available to this account");}
    }}
}
