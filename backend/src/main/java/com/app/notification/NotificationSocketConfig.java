package com.app.notification;
import com.app.auth.AppUserRepository;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import java.time.LocalDateTime; import java.util.*; import java.util.concurrent.*;
@Configuration @EnableWebSocket
public class NotificationSocketConfig implements WebSocketConfigurer {
 private final AppUserRepository users; private final PushHandler handler=new PushHandler();
 public NotificationSocketConfig(AppUserRepository users){this.users=users;}
 public void registerWebSocketHandlers(WebSocketHandlerRegistry registry){registry.addHandler(handler,"/ws/notifications").addInterceptors(new HandshakeInterceptor(){
 public boolean beforeHandshake(ServerHttpRequest req,ServerHttpResponse res,WebSocketHandler h,Map<String,Object> attrs){try{String q=req.getURI().getQuery();String token=q==null?null:Arrays.stream(q.split("&")).filter(x->x.startsWith("token=")).map(x->x.substring(6)).findFirst().orElse(null);var u=users.findAll().stream().filter(x->token!=null&&token.equals(x.getSessionToken())&&x.getSessionExpiresAt()!=null&&x.getSessionExpiresAt().isAfter(LocalDateTime.now())).findFirst().orElse(null);if(u==null)return false;attrs.put("userId",u.getId());return true;}catch(Exception e){return false;}}
 public void afterHandshake(ServerHttpRequest r,ServerHttpResponse s,WebSocketHandler h,Exception e){}
 }).setAllowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*", "https://motovance-frontend.onrender.com");}
 public static class PushHandler extends TextWebSocketHandler {private static final Map<Long,Set<WebSocketSession>> CLIENTS=new ConcurrentHashMap<>();
 public void afterConnectionEstablished(WebSocketSession s){Long id=(Long)s.getAttributes().get("userId");CLIENTS.computeIfAbsent(id,k->ConcurrentHashMap.newKeySet()).add(s);}
 public void afterConnectionClosed(WebSocketSession s,CloseStatus status){Long id=(Long)s.getAttributes().get("userId");if(id!=null&&CLIENTS.containsKey(id))CLIENTS.get(id).remove(s);}
 public static void send(Long userId,String json){for(WebSocketSession s:CLIENTS.getOrDefault(userId,Set.of()))try{if(s.isOpen())s.sendMessage(new TextMessage(json));}catch(Exception ignored){}}
 }
}
