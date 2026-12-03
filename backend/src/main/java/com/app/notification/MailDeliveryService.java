package com.app.notification;
import org.springframework.beans.factory.ObjectProvider; import org.springframework.beans.factory.annotation.Value; import org.springframework.mail.SimpleMailMessage; import org.springframework.mail.javamail.JavaMailSender; import org.springframework.stereotype.Service;
@Service public class MailDeliveryService {
 private final ObjectProvider<JavaMailSender> sender; @Value("${motovance.mail.from:no-reply@motovance.local}") private String from;
 public MailDeliveryService(ObjectProvider<JavaMailSender> sender){this.sender=sender;}
 public void send(String to,String subject,String body){JavaMailSender mail=sender.getIfAvailable();if(mail==null||to==null||to.isBlank()){System.out.println("[Motovance email not configured] to="+to+" subject="+subject+" body="+body);return;}try{SimpleMailMessage m=new SimpleMailMessage();m.setFrom(from);m.setTo(to);m.setSubject(subject);m.setText(body);mail.send(m);}catch(Exception e){System.err.println("Could not send Motovance email: "+e.getMessage());}}
}
