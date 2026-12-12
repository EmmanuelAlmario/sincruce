package co.sincruce.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@org.springframework.scheduling.annotation.EnableScheduling
@SpringBootApplication
public class SincruceApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(SincruceApiApplication.class, args);
	}

}
