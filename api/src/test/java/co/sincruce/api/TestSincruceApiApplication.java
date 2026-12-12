package co.sincruce.api;

import org.springframework.boot.SpringApplication;

public class TestSincruceApiApplication {

	public static void main(String[] args) {
		SpringApplication.from(SincruceApiApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
